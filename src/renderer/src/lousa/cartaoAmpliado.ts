// Quadro ampliado (F8c, prototipo `.quadro.ampliado`): a camera nao se mexe; o cartao cresce por cima do veu ate
// ocupar a area entre as margens, com a letra em 100% qualquer que seja o zoom da lousa. So visual: a posicao e o
// tamanho salvos do quadro nao mudam. Funcoes puras.
import type { Caixa, Viewport } from '../../../shared/model'

/** Distancia do quadro ampliado ate a borda da lousa, em px de tela (prototipo `.quadro.ampliado`). */
export const MARGEM = { esquerda: 96, topo: 74, direita: 96, baixo: 70 }
/** Com uma gaveta solta e aberta (F8a, left 64 + 292 de largura), o quadro ampliado comeca depois dela. */
export const ESQUERDA_COM_GAVETA = 64 + 292 + 32
/** Abaixo disto a margem comeria o quadro: amplia na lousa inteira, com esta folga. */
export const TELA_MINIMA = { largura: 640, altura: 420 }
const FOLGA_PEQUENA = 16

export interface Tela {
  largura: number
  altura: number
}

/** Retangulo em px de tela, a partir do canto de cima a esquerda da lousa. */
export interface Area {
  left: number
  top: number
  width: number
  height: number
}

/** Gaveta fixa: a lousa ja comeca depois dela, vale a margem normal; solta e aberta, cobre a lousa. */
export const margemEsquerda = (gavetaAberta: boolean, fixa: boolean): number =>
  gavetaAberta && !fixa ? ESQUERDA_COM_GAVETA : MARGEM.esquerda

/** A area que o quadro ampliado ocupa na lousa. */
export function areaDoAmpliado(tela: Tela, esquerda: number): Area {
  if (tela.largura < TELA_MINIMA.largura || tela.altura < TELA_MINIMA.altura) {
    return { left: FOLGA_PEQUENA, top: FOLGA_PEQUENA, width: tela.largura - 2 * FOLGA_PEQUENA, height: tela.altura - 2 * FOLGA_PEQUENA }
  }
  return {
    left: esquerda,
    top: MARGEM.topo,
    width: tela.largura - esquerda - MARGEM.direita,
    height: tela.altura - MARGEM.topo - MARGEM.baixo,
  }
}

export interface EstiloCartao {
  left: number
  top: number
  width: number
  height: number
  /** `scale(1/zoom)`, com origem no canto: desfaz o zoom da lousa, e a letra fica em 100%. */
  transform: string
}

/**
 * Estilo do cartao ampliado, relativo ao no (que continua no lugar). O no esta na tela em `vista + posicao * zoom`;
 * o cartao sai dali ate o canto da area. Tamanho em px de tela (o `scale(1/zoom)` cancela o zoom do React Flow).
 */
export function estiloDoAmpliado(area: Area, vista: Viewport, posicao: { x: number; y: number }): EstiloCartao {
  const { zoom } = vista
  const noX = vista.x + posicao.x * zoom
  const noY = vista.y + posicao.y * zoom
  return {
    left: (area.left - noX) / zoom,
    top: (area.top - noY) / zoom,
    width: area.width,
    height: area.height,
    transform: `scale(${1 / zoom})`,
  }
}

/** O quadro aparece (ao menos um pedaco) na lousa com esta vista? Se nao, o `mostrar` leva a camera antes. */
export function quadroNaTela(caixa: Caixa, vista: Viewport, tela: Tela): boolean {
  const x = caixa.x * vista.zoom + vista.x
  const y = caixa.y * vista.zoom + vista.y
  return x < tela.largura && x + caixa.largura * vista.zoom > 0 && y < tela.altura && y + caixa.altura * vista.zoom > 0
}
