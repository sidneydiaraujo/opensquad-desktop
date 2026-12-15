// Vigia dos agentes Codex (T48.4, D101): para cada quadro Codex aberto, acha o arquivo da conversa dele na pasta da
// conta e le o que o Codex acrescenta (estado, modelo, contexto, limites). Conversa nova: o primeiro arquivo que
// aparece depois de o quadro abrir, com a mesma pasta e que nenhum outro quadro tomou. O /new do Codex abre outro
// arquivo na mesma pasta: a vigia passa para ele. So leitura; nada vai para a pasta da conta.
import { join } from 'node:path'
import type { PainelAgente } from '../../../shared/model'
import type { LidoDoGancho } from '../estadoPorGancho'
import { acharArquivoDaSessao, idDoArquivo, mesmaPasta, pastasRecentes, type ListarPastas } from './arquivos'
import { lerLinhaCodex } from './eventos'

/** A primeira linha (session_meta) leva as instrucoes base inteiras: pode passar de 64 KB. */
const PRIMEIRA_LINHA = [64 * 1024, 2 * 1024 * 1024]
/** Por passo, no maximo isto do arquivo (uma conversa retomada pode ter muitos MB). */
const MAIOR_LEITURA = 4 * 1024 * 1024
const NOVA_LINHA = 10

export interface DiscoCodex extends ListarPastas {
  tamanho(arquivo: string): number | null // nao existe -> null
  ler(arquivo: string, inicio: number, fim: number): Buffer
}

export interface DepsVigiaCodex {
  disco: DiscoCodex
  agora(): number
  aoEstado(quadroId: string, lido: LidoDoGancho): void
  aoPainel(quadroId: string, painel: PainelAgente): void
  /** Achou (ou trocou) a conversa do quadro: o id vai para o `codex resume` (T48.3). */
  aoSessao(quadroId: string, sessaoId: string): void
}

type Painel = Omit<PainelAgente, 'quando'>
const VAZIO: Painel = { modelo: null, esforco: null, contexto: null, limites: null }

interface Acompanhado {
  home: string
  cwd: string
  arquivo: string | null
  posicao: number
  resto: Buffer
  /** Arquivos das pastas recentes que ja foram vistos (os de antes de abrir nunca sao desta conversa). */
  conhecidos: Set<string>
  painel: Painel
}

export class VigiaCodex {
  private readonly quadros = new Map<string, Acompanhado>()

  constructor(private readonly deps: DepsVigiaCodex) {}

  /** Quadro Codex abriu. Com `sessaoId` (retomada), segue o arquivo dela a partir do fim. */
  acompanhar(quadroId: string, p: { home: string; cwd: string; sessaoId?: string }): void {
    const conhecidos = new Set<string>()
    for (const pasta of pastasRecentes(p.home, this.deps.agora())) for (const nome of this.deps.disco.listar(pasta)) conhecidos.add(join(pasta, nome))
    const a: Acompanhado = { home: p.home, cwd: p.cwd, arquivo: null, posicao: 0, resto: Buffer.alloc(0), conhecidos, painel: VAZIO }
    this.quadros.set(quadroId, a)
    const arquivo = p.sessaoId ? acharArquivoDaSessao(p.home, p.sessaoId, this.deps.disco) : null
    if (!arquivo) return
    a.arquivo = arquivo
    // o historico so preenche o painel (modelo, limites); o estado dele ja passou
    this.lerNovo(quadroId, a, false)
  }

  esquecer(quadroId: string): void {
    this.quadros.delete(quadroId)
  }

  acompanhando(quadroId: string): boolean {
    return this.quadros.has(quadroId)
  }

  /** Um passo do relogio: procura conversa nova e le o que chegou em cada quadro. */
  passo(): void {
    for (const [id, a] of this.quadros) {
      try {
        this.procurarNova(id, a)
        if (a.arquivo) this.lerNovo(id, a, true)
      } catch {
        // arquivo sumiu ou esta preso no meio da escrita: o proximo passo tenta de novo
      }
    }
  }

  private tomado(arquivo: string, menos: string): boolean {
    for (const [id, a] of this.quadros) if (id !== menos && a.arquivo === arquivo) return true
    return false
  }

  private procurarNova(quadroId: string, a: Acompanhado): void {
    for (const pasta of pastasRecentes(a.home, this.deps.agora())) {
      for (const nome of this.deps.disco.listar(pasta).sort()) {
        const arquivo = join(pasta, nome)
        if (a.conhecidos.has(arquivo) || !idDoArquivo(nome)) continue
        const linha = this.primeiraLinha(arquivo)
        if (linha === null) continue // o Codex ainda esta escrevendo: tenta no proximo passo
        a.conhecidos.add(arquivo)
        const sessao = lerLinhaCodex(linha).sessao
        if (!sessao || !mesmaPasta(sessao.cwd, a.cwd) || this.tomado(arquivo, quadroId)) continue
        a.arquivo = arquivo
        a.posicao = 0
        a.resto = Buffer.alloc(0)
        this.deps.aoSessao(quadroId, sessao.id)
      }
    }
  }

  private primeiraLinha(arquivo: string): string | null {
    for (const n of PRIMEIRA_LINHA) {
      const buf = this.deps.disco.ler(arquivo, 0, n)
      const fim = buf.indexOf(NOVA_LINHA)
      if (fim >= 0) return buf.subarray(0, fim).toString('utf8')
      if (buf.length < n) return null
    }
    return null
  }

  private lerNovo(quadroId: string, a: Acompanhado, comEstado: boolean): void {
    if (!a.arquivo) return
    const tamanho = this.deps.disco.tamanho(a.arquivo)
    if (tamanho === null) return
    if (tamanho < a.posicao) {
      a.posicao = 0
      a.resto = Buffer.alloc(0)
    }
    let painel = a.painel
    let ultimoEstado: LidoDoGancho | null = null
    while (a.posicao < tamanho) {
      const fim = Math.min(tamanho, a.posicao + MAIOR_LEITURA)
      const bloco = Buffer.concat([a.resto, this.deps.disco.ler(a.arquivo, a.posicao, fim)])
      a.posicao = fim
      const ultimaQuebra = bloco.lastIndexOf(NOVA_LINHA)
      a.resto = ultimaQuebra < 0 ? bloco : bloco.subarray(ultimaQuebra + 1)
      if (ultimaQuebra < 0) continue
      for (const linha of bloco.subarray(0, ultimaQuebra).toString('utf8').split('\n')) {
        const lido = lerLinhaCodex(linha)
        if (lido.painel) painel = { ...painel, ...lido.painel }
        if (lido.estado) ultimoEstado = lido.estado
      }
    }
    // varios eventos no mesmo passo: vale o ultimo (trabalhando -> terminou vira so terminou)
    if (comEstado && ultimoEstado) this.deps.aoEstado(quadroId, ultimoEstado)
    if (painel !== a.painel) {
      a.painel = painel
      this.deps.aoPainel(quadroId, { ...painel, quando: this.deps.agora() })
    }
  }
}
