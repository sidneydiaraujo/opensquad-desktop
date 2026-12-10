// Regras puras do quadro de site na lousa (CG-D2b, D91): quando a pagina nativa pode aparecer em cima do corpo
// do quadro e o que o corpo diz quando ela nao pode. A pagina e uma view do main POR CIMA de todo o HTML da
// janela: tapa e come os cliques de tudo que passar por cima dela. Por isso ela so aparece com o corpo inteiro
// na area da lousa, sem encostar em nenhum elemento flutuante e sem nenhum menu ou janela aberta.

export interface Retangulo {
  x: number
  y: number
  largura: number
  altura: number
}

export type MotivoEscondido = 'sobreposto' | 'zoom' | 'fora-da-area' | 'encosta' | 'sem-corpo' | 'movendo'

export type DecisaoDaVista = { mostrar: true; retangulo: Retangulo } | { mostrar: false; motivo: MotivoEscondido }

/** Abaixo disto a letra da pagina fica pequena demais para usar: o quadro pede para chegar mais perto. */
export const ZOOM_MINIMO_DO_SITE = 0.5

/** Folga de pixel: o arredondamento do navegador nao pode esconder um corpo que cabe. */
const FOLGA_PX = 1

export const retanguloDe = (r: { left: number; top: number; width: number; height: number }): Retangulo => ({
  x: r.left,
  y: r.top,
  largura: r.width,
  altura: r.height,
})

/** Numeros inteiros, como o main guarda; nunca com largura ou altura zero. */
export function retanguloArredondado(r: Retangulo): Retangulo {
  return {
    x: Math.round(r.x),
    y: Math.round(r.y),
    largura: Math.max(1, Math.round(r.largura)),
    altura: Math.max(1, Math.round(r.altura)),
  }
}

export function mesmoRetangulo(a: Retangulo | null, b: Retangulo | null): boolean {
  if (!a || !b) return a === b
  return a.x === b.x && a.y === b.y && a.largura === b.largura && a.altura === b.altura
}

/** Se os dois se cobrem em alguma area (encostar so na borda nao conta). */
export function seCobrem(a: Retangulo, b: Retangulo): boolean {
  return a.x < b.x + b.largura && b.x < a.x + a.largura && a.y < b.y + b.altura && b.y < a.y + a.altura
}

/** O corpo cabe inteiro na area (com 1 px de folga). */
export function cabeNaArea(corpo: Retangulo, area: Retangulo): boolean {
  return (
    corpo.x >= area.x - FOLGA_PX &&
    corpo.y >= area.y - FOLGA_PX &&
    corpo.x + corpo.largura <= area.x + area.largura + FOLGA_PX &&
    corpo.y + corpo.altura <= area.y + area.altura + FOLGA_PX
  )
}

interface Entrada {
  /** O corpo do quadro, em pixels da janela. */
  corpo: Retangulo
  /** A area da lousa (onde o React Flow desenha), em pixels da janela. */
  area: Retangulo
  /** Os elementos flutuantes que estao na tela agora (topo, gaveta, minimapa, zoom, barra de envio...). */
  flutuantes: readonly Retangulo[]
  /** O zoom da lousa. */
  zoom: number
  /** Ha menu, janela ou lista aberta por cima da lousa. */
  sobreposto: boolean
}

/** Mostra a pagina so quando nada a atrapalha; senao diz por que esconde. */
export function decidirVista({ corpo, area, flutuantes, zoom, sobreposto }: Entrada): DecisaoDaVista {
  if (sobreposto) return { mostrar: false, motivo: 'sobreposto' }
  if (!(corpo.largura > 0 && corpo.altura > 0)) return { mostrar: false, motivo: 'sem-corpo' }
  if (zoom < ZOOM_MINIMO_DO_SITE) return { mostrar: false, motivo: 'zoom' }
  if (!cabeNaArea(corpo, area)) return { mostrar: false, motivo: 'fora-da-area' }
  if (flutuantes.some((f) => seCobrem(corpo, f))) return { mostrar: false, motivo: 'encosta' }
  return { mostrar: true, retangulo: retanguloArredondado(corpo) }
}

/** A frase do corpo quando a pagina esta escondida; null = nada (um menu aberto some sozinho). */
export function avisoDoCorpo(motivo: MotivoEscondido): string | null {
  if (motivo === 'zoom') return 'Aproxime para usar'
  if (motivo === 'fora-da-area' || motivo === 'encosta') return 'Arraste o quadro para a área livre'
  return null // 'movendo' nao tem frase: o corpo mostra o monograma e o nome, apagados
}

/** O zoom que vai ao main: tres casas bastam, e evita reenviar por ruido do ponto flutuante. */
export const zoomParaEnvio = (zoom: number): number => Math.round(zoom * 1000) / 1000

/** Identifica o que ja foi dito ao main: so se manda de novo quando isto muda. */
export function chaveDeEnvio(retangulo: Retangulo, zoom: number): string {
  return `${retangulo.x},${retangulo.y},${retangulo.largura},${retangulo.altura}@${zoomParaEnvio(zoom)}`
}

/** Quanto tempo o corpo precisa ficar parado (mesmo retangulo arredondado e mesmo zoom) para a pagina voltar. */
export const PARADO_MS = 150

/** Ultima chave medida do corpo (null = ainda nao mediu) e quando ela mudou pela ultima vez. */
export interface MovimentoDoCorpo {
  chave: string | null
  mudouEm: number
}

/** Antes de qualquer medida: nada se moveu, entao o primeiro aparecimento nao espera. */
export const SEM_MOVIMENTO: MovimentoDoCorpo = { chave: null, mudouEm: Number.NEGATIVE_INFINITY }

/**
 * Atualiza o que se sabe do movimento a cada medida do corpo. So conta como "mexeu" quando a chave (retangulo
 * arredondado + zoom) muda; a primeira medida nunca conta. `chave` null (corpo sem tamanho) nao muda nada.
 */
export function acompanharMovimento(antes: MovimentoDoCorpo, chave: string | null, agoraMs: number): MovimentoDoCorpo {
  if (chave === null || chave === antes.chave) return antes
  return { chave, mudouEm: antes.chave === null ? antes.mudouEm : agoraMs }
}

/** O corpo ja esta parado ha tempo bastante para a pagina voltar? */
export function deveMostrarDepoisDeParar(ultimaMudancaMs: number, agoraMs: number): boolean {
  return agoraMs - ultimaMudancaMs >= PARADO_MS
}

/** Quantos ms faltam para o corpo contar como parado (0 = ja esta). Serve para marcar o relogio da volta. */
export function faltaParaParar(ultimaMudancaMs: number, agoraMs: number): number {
  return Math.max(0, PARADO_MS - (agoraMs - ultimaMudancaMs))
}

/** A decisao da vista, mas com a pagina fora enquanto o corpo ainda se mexe: o `esconder` sai uma vez, no comeco. */
export function comMovimento(decisao: DecisaoDaVista, movimento: MovimentoDoCorpo, agoraMs: number): DecisaoDaVista {
  if (!decisao.mostrar || deveMostrarDepoisDeParar(movimento.mudouEm, agoraMs)) return decisao
  return { mostrar: false, motivo: 'movendo' }
}
