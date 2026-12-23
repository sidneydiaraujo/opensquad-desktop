// Links no terminal (T8.3, refeito na Fatia 50): URL abre no navegador; arquivo citado abre no leitor. As regras de
// achar sao puras; quem existe, o main diz (resolverLink.ts). O que esta na tela e perguntado antes de o mouse chegar.
import type { IDisposable, ILink, Terminal } from '@xterm/xterm'
import { MAXIMO_DE_PASTAS_CITADAS, type AchadoCitado } from '../../../shared/citado'
import { leiturasDaLinha, pastasPorPerto, type TextoComCelulas } from './linhaLogica'
import type { MemoriaDeLinks, Pergunta } from './resolverLink'

export type TipoLink = 'url' | 'arquivo'

export interface LinkAchado {
  inicio: number
  fim: number // exclusivo
  texto: string
  tipo: TipoLink
}

const URL_WEB = /https?:\/\/[^\s"'<>`]+/g
const PONTUACAO_NO_FIM = /[.,;:!?)\]}'"]+$/
/** Letra de nome de arquivo, com acento. */
const L = '[\\p{L}\\p{M}\\p{N}_@.+-]'
const RAIZ = '(?:[A-Za-z]:[\\\\/]|~[\\\\/]|\\.{1,2}[\\\\/]|/)?'
const LINHA = '((?::\\d+){0,2})'
/** Nome solto (sem pasta) so vira link com estas extensoes: "e.g." e "v1.2" ficam de fora. */
const SOLTAS =
  'markdown|mdx|md|txt|log|csv|jsonc|json|yml|yaml|toml|ini|env|tsx|ts|jsx|js|mjs|cjs|scss|css|html|' +
  'py|cs|java|go|rs|rb|php|sql|sh|ps1|bat|lock|pdf|docx|xlsx|pptx|png|jpg|jpeg|svg|webp|gif|mp4|mp3'
const EXTENSOES_SOLTAS = new Set(SOLTAS.split('|'))
// C:\x\y.md, ./a.ts, docs/ESTADO.md:12, relatório.md. Nao comeca no meio de outra palavra.
const CAMINHO = new RegExp(
  `(?<![\\p{L}\\p{N}_./\\\\:@~-])(${RAIZ}(?:${L}+[\\\\/])*[\\p{L}\\p{N}_@+-]${L}*\\.([A-Za-z][A-Za-z0-9]{0,7}))${LINHA}(?![\\p{L}\\p{N}_\\\\/])`,
  'gu',
)
const SEM_EXTENSAO = new RegExp(
  `(?<![\\p{L}\\p{N}_./\\\\:@~-])(${RAIZ}(?:${L}+[\\\\/])*(?:Dockerfile|Makefile|LICENSE|\\.env(?:\\.[a-z]+)?|\\.gitignore))(?![\\p{L}\\p{N}_./\\\\])`,
  'gu',
)
const FIM_COM_EXTENSAO = `\\.(?:${SOLTAS})${LINHA}(?![\\p{L}\\p{N}_\\\\/]|\\.[\\p{L}\\p{N}])`
const DENTRO = '[^<>:"|?*`\\r\\n]'
/** Nomes com espaco: caminho com pasta, texto entre aspas e item de lista. So valem se o arquivo existir. */
const COM_ESPACO = [
  new RegExp(`(?<![\\p{L}\\p{N}_./\\\\:@~-])((?:[A-Za-z]:[\\\\/]|~[\\\\/]|(?:${L}+[\\\\/])+)${DENTRO}{1,240}?${FIM_COM_EXTENSAO})`, 'giu'),
  new RegExp(`(?<=["'\`“‘(])([^\\s"'\`“”‘’()]${DENTRO}{0,240}?${FIM_COM_EXTENSAO})(?=["'\`”’)])`, 'giu'),
  new RegExp(`(?<=^[\\s\\-*•●⏺⎿└├│─>☐☒✔✓✅]*(?:\\d+[.)]\\s+)?)([\\p{L}\\p{N}_(\\[]${DENTRO}{0,240}?${FIM_COM_EXTENSAO})`, 'giu'),
]

/**
 * URLs e textos da linha que parecem arquivo. Podem se sobrepor ("Plano geral.md" e "geral.md"): so um deles existe,
 * e `semSobrepor` fica com o maior dos que existem. Os de texto simples vem antes dos de nome com espaco.
 */
export function acharLinks(linha: string): LinkAchado[] {
  const links: LinkAchado[] = []
  for (const achou of linha.matchAll(URL_WEB)) {
    const texto = achou[0].replace(PONTUACAO_NO_FIM, '')
    links.push({ inicio: achou.index, fim: achou.index + texto.length, texto, tipo: 'url' })
  }
  const urls = [...links]
  const anotar = (inicio: number, texto: string): void => {
    const fim = inicio + texto.length
    if (urls.some((l) => inicio < l.fim && fim > l.inicio)) return
    if (links.some((l) => l.inicio === inicio && l.fim === fim)) return
    links.push({ inicio, fim, texto, tipo: 'arquivo' })
  }
  for (const achou of linha.matchAll(CAMINHO)) {
    if (/[\\/]/.test(achou[1] ?? '') || EXTENSOES_SOLTAS.has((achou[2] ?? '').toLowerCase())) anotar(achou.index, achou[0])
  }
  for (const achou of linha.matchAll(SEM_EXTENSAO)) anotar(achou.index, achou[0])
  for (const regra of COM_ESPACO) {
    for (const achou of linha.matchAll(regra)) if (achou[0].includes(' ')) anotar(achou.index, achou[0])
  }
  return links.sort((a, b) => a.inicio - b.inicio)
}

/** Fica com o maior de cada lugar, na ordem da linha. */
export function semSobrepor<T extends { inicio: number; fim: number }>(links: T[]): T[] {
  const ficam: T[] = []
  for (const l of [...links].sort((a, b) => b.fim - b.inicio - (a.fim - a.inicio))) {
    if (!ficam.some((f) => l.inicio < f.fim && l.fim > f.inicio)) ficam.push(l)
  }
  return ficam.sort((a, b) => a.inicio - b.inicio)
}

/** Link OSC 8 com file:///C:/... vira o caminho do Windows; outro protocolo = null. */
export function arquivoDeUri(uri: string): string | null {
  try {
    const u = new URL(uri)
    if (u.protocol !== 'file:') return null
    return decodeURIComponent(u.pathname).replace(/^\/(?=[A-Za-z]:)/, '')
  } catch {
    return null
  }
}

export interface AcoesLink {
  abrirUrl(url: string): void
  /** Ausente (terminal de login): caminhos nao viram link. `repoIds`: a pasta do quadro e o projeto em que ele mexe. */
  arquivo?: { repoIds: string[]; memoria: MemoriaDeLinks; abrir(achado: AchadoCitado): void }
}

interface Candidato {
  l: LinkAchado
  leitura: TextoComCelulas
}

/** Um link pronto para o clique, com as celulas que ocupa (1-based, inclusive). */
export interface LinkPronto {
  texto: string
  range: ILink['range']
  abrir(): void
}

/** Celulas do link e a posicao dele, igual para as duas leituras da mesma linha; null se nao passa pela linha `y`. */
function lugarNoTerminal(l: LinkAchado, leitura: TextoComCelulas, y: number, colunas: number) {
  const start = leitura.inicio[l.inicio]
  const end = leitura.fim[l.fim - 1]
  if (!start || !end || start.y > y || end.y < y) return null
  return { range: { start, end }, inicio: start.y * colunas + start.x, fim: end.y * colunas + end.x + 1 }
}

/** Espera depois do ultimo desenho para olhar a tela de novo; e o maximo com o agente escrevendo sem parar. */
const ESPERA_MS = 200
const ESPERA_MAXIMA_MS = 800
/** O mouse pode tremer isto (px) entre apertar e soltar. */
const TREMOR = 6

/** Procura e abre os links de um terminal. */
export class LinksDoTerminal {
  constructor(
    private readonly term: Terminal,
    private readonly acoes: () => AcoesLink,
  ) {}

  private candidatos(y: number): Candidato[] {
    return leiturasDaLinha(this.term.buffer.active, y - 1, this.term.cols).flatMap((leitura) =>
      acharLinks(leitura.texto).map((l) => ({ l, leitura })),
    )
  }

  private pergunta(y: number, repoIds: string[]): Pergunta {
    return { repoIds, pastas: pastasPorPerto(this.term.buffer.active, y - 1, this.term.cols, MAXIMO_DE_PASTAS_CITADAS) }
  }

  /** Links da linha `y` (1-based) com o que ja se sabe; `faltam` = textos que o main ainda nao respondeu. */
  naLinha(y: number): { links: LinkPronto[]; faltam: string[]; pergunta: Pergunta | null } {
    const candidatos = this.candidatos(y)
    if (candidatos.length === 0) return { links: [], faltam: [], pergunta: null }
    const { arquivo, abrirUrl } = this.acoes()
    const pergunta = arquivo ? this.pergunta(y, arquivo.repoIds) : null
    const faltam: string[] = []
    const prontos: Array<LinkPronto & { inicio: number; fim: number }> = []
    for (const { l, leitura } of candidatos) {
      const lugar = lugarNoTerminal(l, leitura, y, this.term.cols)
      if (!lugar) continue
      if (l.tipo === 'url') prontos.push({ texto: l.texto, ...lugar, abrir: () => abrirUrl(l.texto) })
      else if (arquivo && pergunta) {
        const achado = arquivo.memoria.sabe(pergunta, l.texto)
        if (achado === undefined) faltam.push(l.texto)
        else if (achado) prontos.push({ texto: l.texto, ...lugar, abrir: () => arquivo.abrir(achado) })
      }
    }
    return { links: semSobrepor(prontos), faltam, pergunta }
  }

  /** Como `naLinha`, esperando o main responder o que falta. */
  async naLinhaComResposta(y: number): Promise<LinkPronto[]> {
    const { faltam, pergunta, links } = this.naLinha(y)
    if (faltam.length === 0 || !pergunta) return links
    await this.acoes().arquivo?.memoria.pedir(pergunta, faltam)
    return this.naLinha(y).links
  }

  /** Pergunta agora ao main tudo o que esta a vista: quando o mouse chegar, a resposta ja esta guardada. */
  adiantar(): void {
    const { arquivo } = this.acoes()
    if (!arquivo) return
    const topo = this.term.buffer.active.viewportY
    const lotes = new Map<string, { pergunta: Pergunta; textos: string[] }>()
    for (let y = topo + 1; y <= topo + this.term.rows; y++) {
      const textos = this.candidatos(y).filter(({ l }) => l.tipo === 'arquivo').map(({ l }) => l.texto)
      if (textos.length === 0) continue
      const pergunta = this.pergunta(y, arquivo.repoIds)
      const chave = pergunta.pastas.join('|')
      const lote = lotes.get(chave)
      if (lote) lote.textos.push(...textos)
      else lotes.set(chave, { pergunta, textos })
    }
    for (const { pergunta, textos } of lotes.values()) void arquivo.memoria.pedir(pergunta, textos)
  }

  /** O link na celula do mouse (o ponto ja vem corrigido do zoom por escala.ts); null fora do terminal. */
  celulaDoPonto(x: number, y: number): { x: number; y: number } | null {
    const tela = this.term.element?.querySelector<HTMLElement>('.xterm-screen')
    if (!tela || tela.offsetWidth === 0) return null
    const caixa = tela.getBoundingClientRect()
    const coluna = Math.floor((x - caixa.left) / (tela.offsetWidth / this.term.cols)) + 1
    const linha = Math.floor((y - caixa.top) / (tela.offsetHeight / this.term.rows)) + 1
    if (coluna < 1 || coluna > this.term.cols || linha < 1 || linha > this.term.rows) return null
    return { x: coluna, y: linha + this.term.buffer.active.viewportY }
  }
}

/** O link que ocupa a celula. Puro. */
export function linkNaCelula(links: LinkPronto[], celula: { x: number; y: number }, colunas: number): LinkPronto | null {
  const aqui = celula.y * colunas + celula.x
  const de = (c: { x: number; y: number }): number => c.y * colunas + c.x
  return links.find((l) => de(l.range.start) <= aqui && aqui <= de(l.range.end)) ?? null
}

/** Chama `fazer` um pouco depois do ultimo aviso, sem passar de `maximo` com avisos sem parar. */
function comCalma(fazer: () => void): { avisar(): void; parar(): void } {
  let relogio: number | undefined
  let desde = 0
  const agora = (): void => {
    relogio = undefined
    desde = 0
    fazer()
  }
  return {
    avisar: () => {
      if (desde === 0) desde = Date.now()
      window.clearTimeout(relogio)
      relogio = window.setTimeout(agora, Math.max(0, Math.min(ESPERA_MS, desde + ESPERA_MAXIMA_MS - Date.now())))
    },
    parar: () => window.clearTimeout(relogio),
  }
}

/**
 * Liga os links. O xterm so sublinha e troca o ponteiro; o clique e nosso: vale o link que estava embaixo do mouse ao
 * APERTAR, mesmo que o agente tenha redesenhado a tela antes de soltar.
 */
export function ligarLinks(term: Terminal, el: HTMLElement, acoes: () => AcoesLink): IDisposable {
  const links = new LinksDoTerminal(term, acoes)
  const paraXterm = (prontos: LinkPronto[]): ILink[] | undefined =>
    prontos.length > 0 ? prontos.map((p) => ({ range: p.range, text: p.texto, activate: () => undefined })) : undefined
  const provedor = term.registerLinkProvider({
    provideLinks(y, devolver) {
      const { links: prontos, faltam } = links.naLinha(y)
      if (faltam.length === 0) devolver(paraXterm(prontos))
      else void links.naLinhaComResposta(y).then((r) => devolver(paraXterm(r)))
    },
  })
  const adiantar = comCalma(() => links.adiantar())
  const desenhou = term.onRender(adiantar.avisar)

  let apertou: { x: number; y: number; links: Promise<LinkPronto | null> } | null = null
  const aoApertar = (e: MouseEvent): void => {
    apertou = null
    if (e.button !== 0 || e.detail > 1 || e.shiftKey || e.altKey) return
    const celula = links.celulaDoPonto(e.clientX, e.clientY)
    if (!celula) return
    const colunas = term.cols
    apertou = { x: e.clientX, y: e.clientY, links: links.naLinhaComResposta(celula.y).then((l) => linkNaCelula(l, celula, colunas)) }
  }
  const aoSoltar = (e: MouseEvent): void => {
    const inicio = apertou
    apertou = null
    if (!inicio || Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > TREMOR) return
    void inicio.links.then((link) => link?.abrir())
  }
  // na captura: com o mouse entregue ao programa (tela cheia do Claude), o xterm segura o evento
  el.addEventListener('mousedown', aoApertar, true)
  el.addEventListener('mouseup', aoSoltar, true)
  return {
    dispose: () => {
      el.removeEventListener('mousedown', aoApertar, true)
      el.removeEventListener('mouseup', aoSoltar, true)
      adiantar.parar()
      desenhou.dispose()
      provedor.dispose()
    },
  }
}
