// Dono do documento de blocos em memoria (T37.3): carrega uma vez, aplica operacoes, avisa a tela e
// manda gravar agrupado. Nao conhece Electron: o disco e o aviso chegam por fora (testado com disco em memoria).
import { LIMITES_BLOCOS, documentoVazio, type DocumentoBlocos } from '../../shared/blocos'
import { conectoresSemQuadro } from '../../shared/blocos/limpeza'
import { migrarNotas } from '../../shared/blocos/migrar'
import { aplicarOps, type Op, type Recusa } from '../../shared/blocos/ops'
import type { RespostaAplicar } from '../../shared/ipcBlocos'
import type { Nota } from '../../shared/model'
import { log } from '../log'
import { criarGravador, type DiscoBlocos, type Gravador } from './arquivo'
import { lerBlocos, passaDoLimite } from './esquema'

export interface DepsServicoBlocos {
  disco: DiscoBlocos
  avisar(ops: Op[]): void
  gravador?: Gravador
  /** As notas do estado (T26), para virarem blocos de texto uma vez so (T38.7). O estado nao e alterado. */
  notas?(): Nota[]
  /** Ids dos quadros do estado (T39.1): ponta-quadro so vale se o quadro existe. */
  quadros?(): string[]
}

export interface ServicoBlocos {
  carregar(): Promise<{ aviso: string | null }>
  listar(): { doc: DocumentoBlocos; soLeitura: boolean }
  aplicar(ops: Op[]): RespostaAplicar
  /** Grava o que esta pendente agora (before-quit). */
  despejar(): Promise<void>
  temPendencia(): boolean
  /** Tira os conectores cuja ponta era um quadro que saiu, e avisa a tela (T39.1). */
  limparQuadros(): void
}

const AVISO_ESTRAGADO = 'O arquivo de blocos estava estragado e foi guardado à parte.'
const AVISO_NOVO = 'O arquivo de blocos é de uma versão mais nova do Mãozinha: ele abre só para ler e não é alterado.'
const AVISO_CHEIO = 'O documento de blocos passaria de 8 MB; a mudança foi recusada.'

/** Operacoes que podem aumentar o documento (so nelas vale conferir o teto de 8 MB). */
const CRESCE = new Set<Op['op']>(['criar', 'atualizar', 'ligar', 'ajustarConector', 'religar'])

function recusarTudo(ops: Op[], aviso: string): RespostaAplicar {
  return { inversas: [], recusadas: ops.map((_, indice): Recusa => ({ indice, motivo: 'limite' })), aviso }
}

/** O zod so sabe o teto geral do texto; o do tipo do bloco se confere aqui, antes de aplicar. */
function separarPeloLimite(doc: DocumentoBlocos, ops: Op[]): { antes: Recusa[]; indices: number[]; validas: Op[] } {
  const antes: Recusa[] = []
  const indices: number[] = []
  const validas = ops.filter((op, i) => {
    const bloco = op.op === 'atualizar' ? doc.blocos.find((b) => b.id === op.id) : undefined
    const passou = passaDoLimite(bloco, op)
    if (passou) antes.push({ indice: i, motivo: 'limite' })
    else indices.push(i)
    return !passou
  })
  return { antes, indices, validas }
}

export function criarServicoBlocos(deps: DepsServicoBlocos): ServicoBlocos {
  let doc = documentoVazio()
  let soLeitura = false
  const gravador =
    deps.gravador ??
    criarGravador({
      disco: deps.disco,
      aoGravar: (ms, bytes) => log('info', `blocos: gravou ${Math.round(bytes / 1024)} KB em ${ms} ms`),
      aoErro: (erro) => log('warn', 'blocos: a gravação falhou', erro),
    })

  async function isolar(): Promise<void> {
    try {
      await deps.disco.isolar()
    } catch (erro) {
      log('warn', 'blocos: não foi possível guardar o arquivo estragado', erro)
    }
  }

  async function ler(): Promise<{ aviso: string | null }> {
    const texto = await deps.disco.ler()
    if (texto === null) return { aviso: null }
    try {
      const lido = lerBlocos(JSON.parse(texto))
      doc = lido.doc
      soLeitura = lido.soLeitura
      if (lido.descartados > 0) log('warn', `blocos: ${lido.descartados} item(ns) fora do formato saíram na leitura`)
      return { aviso: lido.soLeitura ? AVISO_NOVO : null }
    } catch (erro) {
      log('warn', 'blocos: arquivo estragado', erro)
      await isolar()
      doc = documentoVazio()
      return { aviso: AVISO_ESTRAGADO }
    }
  }

  function aplicar(ops: Op[]): RespostaAplicar {
    if (soLeitura) return recusarTudo(ops, AVISO_NOVO)
    const { antes, indices, validas } = separarPeloLimite(doc, ops)
    const r = aplicarOps(doc, validas, deps.quadros ? { quadros: new Set(deps.quadros()) } : {})
    if (validas.some((o) => CRESCE.has(o.op)) && JSON.stringify(r.doc).length > LIMITES_BLOCOS.bytesDocumento) {
      return recusarTudo(ops, AVISO_CHEIO)
    }
    const recusadas = [...antes, ...r.recusadas.map((x) => ({ ...x, indice: indices[x.indice] ?? x.indice }))].sort(
      (a, b) => a.indice - b.indice,
    )
    if (r.inversas.length === 0) return { inversas: [], recusadas }
    doc = r.doc
    const recusados = new Set(recusadas.map((x) => x.indice))
    const aceitas = ops.filter((_, i) => !recusados.has(i))
    gravador.marcar(() => JSON.stringify(doc))
    deps.avisar(aceitas)
    return { inversas: r.inversas, recusadas }
  }

  function limparQuadros(): void {
    if (!deps.quadros || soLeitura) return
    const ids = conectoresSemQuadro(doc, new Set(deps.quadros()))
    if (ids.length === 0) return
    aplicar([{ op: 'desligar', ids }])
    log('info', `blocos: ${ids.length} linha(s) de um quadro fechado saíram`)
  }

  return {
    async carregar() {
      const r = await ler()
      // T38.7: as notas entram uma vez so; um documento so de leitura nao muda
      if (deps.notas && !soLeitura) {
        const m = migrarNotas(doc, deps.notas())
        if (m.mudou) {
          doc = m.doc
          gravador.marcar(() => JSON.stringify(doc))
        }
      }
      // quadro fechado com o app fora (ou antes desta versao): a linha que ia ate ele sai
      limparQuadros()
      return r
    },

    listar: () => ({ doc, soLeitura }),

    aplicar,

    async despejar() {
      await gravador.despejar()
    },

    temPendencia: () => gravador.temPendencia(),

    limparQuadros,
  }
}
