// O `atualizar_blocos` (F6, T42.3): o agente so muda o que ele mesmo criou (D81). Puro: monta as ops e, depois do
// `aplicar`, a resposta item a item. Conteudo vira `atualizar` (com a rev do agente); caixa vira `mover`.
import { LIMITES_BLOCOS, type Bloco, type Caixa, type DocumentoBlocos } from '../../../shared/blocos'
import { opsSoltarSetas } from '../../../shared/blocos/arranjo'
import { camposDaLetra } from '../../../shared/blocos/letra'
import { CAMPOS_DO_TIPO, type CamposConteudo, type Op } from '../../../shared/blocos/ops'
import { semControles } from '../../../shared/digitar'
import type { RespostaAplicar } from '../../../shared/ipcBlocos'
import { alcanceDoQuadro, ehDoQuadro } from './alcance'

export const LIMITE_ATUALIZAR = 40

export interface ItemAtualizar extends CamposConteudo {
  id: string
  rev: number
  x?: number
  y?: number
  largura?: number
  altura?: number
  /** Letra em px, como na barra da tela. */
  letra?: number
}

export interface PlanoAtualizacao {
  ops: Op[]
  /** Uma linha por item; `null` = depende do que o `aplicar` responder. */
  linhas: Array<string | null>
  /** Para cada op, o indice do item que a pediu. */
  mapa: number[]
  /** Campos que o tipo do bloco nao tem, por item (vao na linha do "ok"). */
  ignorados: string[][]
}

export type Atualizacao = ({ ok: true } & PlanoAtualizacao) | { ok: false; erro: string }

const CHAVES: ReadonlyArray<keyof CamposConteudo> = ['texto', 'titulo', 'cor', 'forma', 'borda', 'fonte', 'tamanho', 'alinhar', 'negrito', 'etiquetas']
const L = LIMITES_BLOCOS.letras

const conteudoDe = (b: Bloco): string => (b.tipo === 'frame' ? `o título atual é ${JSON.stringify(b.titulo)}` : `o texto atual é ${JSON.stringify(b.texto)}`)

/** Recusa de um item antes de qualquer op, ou null se ele pode virar ops. */
function recusaDoItem(b: Bloco | undefined, item: ItemAtualizar, quadroId: string, alcance: ReadonlySet<string>): string | null {
  if (!b || !alcance.has(b.id)) return `${item.id}: não existe ou está fora do seu alcance.`
  if (!ehDoQuadro(b, quadroId)) {
    const dono = b.origem.de === 'usuario' ? 'do usuário' : 'de outro agente'
    return `${item.id}: recusado: bloco ${dono}; crie um bloco novo ligado a ele.`
  }
  if (b.travado) return `${item.id}: recusado: o usuário travou este bloco; peça para ele destravar.`
  if (b.rev !== item.rev) return `${item.id}: rev velha (a atual é ${b.rev}); ${conteudoDe(b)}. Mande de novo com rev ${b.rev}.`
  return null
}

const limpar = (t: string, teto: number): string => semControles(t).slice(0, teto)

/** Os campos de conteudo que o tipo tem (texto limpo e cortado no teto); o resto vai para `ignorados`. */
function camposDo(b: Bloco, item: ItemAtualizar): { campos: CamposConteudo; ignorados: string[] } {
  const tem = new Set(CAMPOS_DO_TIPO[b.tipo])
  const campos: Record<string, unknown> = {}
  const ignorados: string[] = []
  for (const chave of CHAVES) {
    const valor = item[chave]
    if (valor === undefined) continue
    if (!tem.has(chave)) ignorados.push(chave)
    else if (chave === 'texto' && b.tipo !== 'frame') campos.texto = limpar(String(valor), L[b.tipo])
    else if (chave === 'titulo') campos.titulo = limpar(String(valor), L.frame)
    else campos[chave] = valor
  }
  // a letra vira a escala do tipo (e, se o tamanho mudou junto, sobre ele)
  if (item.letra !== undefined) Object.assign(campos, camposDaLetra((campos.tamanho ? { ...b, tamanho: campos.tamanho } : b) as Bloco, item.letra), item.negrito === undefined ? {} : { negrito: item.negrito })
  if (b.tipo === 'frame') delete campos.negrito
  return { campos: campos as CamposConteudo, ignorados }
}

const coordenada = (v: number): number => Math.round(Math.max(-LIMITES_BLOCOS.coordenada, Math.min(LIMITES_BLOCOS.coordenada, v)))
const lado = (v: number): number => Math.round(Math.max(LIMITES_BLOCOS.ladoMinimo, Math.min(LIMITES_BLOCOS.coordenada, v)))

/** A caixa nova (coordenadas absolutas), ou undefined se o item nao mexe nela. */
function caixaDo(b: Bloco, item: ItemAtualizar): Caixa | undefined {
  if (item.x === undefined && item.y === undefined && item.largura === undefined && item.altura === undefined) return undefined
  const c = b.caixa
  return {
    x: coordenada(item.x ?? c.x),
    y: coordenada(item.y ?? c.y),
    largura: lado(item.largura ?? c.largura),
    altura: lado(item.altura ?? c.altura),
  }
}

/** As ops do pedido. Recusa inteira so quando passa do limite ou nao vem nada. */
export function planejarAtualizacao(doc: DocumentoBlocos, quadroId: string, itens: readonly ItemAtualizar[]): Atualizacao {
  if (itens.length === 0) return { ok: false, erro: 'Nada para atualizar: mande ao menos um bloco.' }
  if (itens.length > LIMITE_ATUALIZAR) return { ok: false, erro: `No máximo ${LIMITE_ATUALIZAR} blocos por chamada; divida em mais chamadas.` }
  const alcance = alcanceDoQuadro(doc, quadroId)
  const porId = new Map(doc.blocos.map((b) => [b.id, b]))
  const vistos = new Set<string>()
  const plano: PlanoAtualizacao = { ops: [], linhas: [], mapa: [], ignorados: [] }
  itens.forEach((item, i) => {
    const b = porId.get(item.id)
    const recusa = vistos.has(item.id) ? `${item.id}: aparece duas vezes nesta chamada; mande uma vez só.` : recusaDoItem(b, item, quadroId, alcance)
    vistos.add(item.id)
    plano.ignorados.push([])
    if (recusa !== null || !b) {
      plano.linhas.push(recusa)
      return
    }
    const { campos, ignorados } = camposDo(b, item)
    plano.ignorados[i] = ignorados
    const caixa = caixaDo(b, item)
    if (Object.keys(campos).length > 0) {
      plano.ops.push({ op: 'atualizar', id: b.id, revBase: item.rev, campos })
      plano.mapa.push(i)
    }
    if (caixa) {
      plano.ops.push({ op: 'mover', caixas: [{ id: b.id, caixa }] })
      plano.mapa.push(i)
    }
    plano.linhas.push(plano.mapa.at(-1) === i ? null : `${item.id}: nada para mudar${ignorados.length > 0 ? ` (o ${b.tipo} não tem ${ignorados.join(', ')})` : ''}.`)
  })
  // seta presa pelo "organizar" volta a escolher o lado quando um bloco dela muda de lugar
  plano.ops.push(...opsSoltarSetas(doc, plano.ops.flatMap((o) => (o.op === 'mover' ? o.caixas.map((c) => c.id) : []))))
  return { ok: true, ...plano }
}

function linhaDaRecusa(id: string, motivo: string, atual: Bloco | undefined): string {
  if (motivo === 'rev-velha' && atual) return `${id}: rev velha (a atual é ${atual.rev}); ${conteudoDe(atual)}. Mande de novo com rev ${atual.rev}.`
  if (motivo === 'limite') return `${id}: passa do limite da lousa.`
  return `${id}: não existe ou está fora do seu alcance.`
}

/** O texto que o `atualizar_blocos` devolve. `depois` = o documento depois do `aplicar` (para a rev nova). */
export function respostaDaAtualizacao(
  itens: readonly ItemAtualizar[],
  plano: PlanoAtualizacao,
  r: RespostaAplicar,
  depois: DocumentoBlocos,
): string {
  const linhas = [...plano.linhas]
  for (const recusa of r.recusadas) {
    const i = plano.mapa[recusa.indice]
    const item = i === undefined ? undefined : itens[i]
    if (i === undefined || !item || linhas[i] !== null) continue // a primeira recusa do item vale
    linhas[i] = r.aviso ? `${item.id}: não aplicado.` : linhaDaRecusa(item.id, recusa.motivo, recusa.atual)
  }
  const porId = new Map(depois.blocos.map((b) => [b.id, b]))
  const saida = itens.map((item, i) => {
    const pronta = linhas[i]
    if (pronta !== null && pronta !== undefined) return `- ${pronta}`
    const rev = porId.get(item.id)?.rev ?? item.rev
    const ign = plano.ignorados[i] ?? []
    return `- ${item.id}: ok (rev ${rev})${ign.length > 0 ? `; ignorei ${ign.join(', ')}: o bloco não tem` : ''}.`
  })
  return semControles(['[Mãozinha] Resultado do atualizar_blocos:', ...saida, ...(r.aviso ? ['', r.aviso] : [])].join('\n'))
}
