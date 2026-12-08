// Criar bloco desenhando (0.4.20, pedido de 07/12): a ferramenta da barra fica armada, o usuario aperta e
// arrasta na lousa e o bloco nasce nessa caixa. Puro: quem escuta o mouse e a CamadaDesenho.
import { TAMANHO_NOVO, type Bloco, type Caixa } from '../../../../shared/blocos'
import type { TipoBlocoNovo } from '../foco'

/** Menor caixa de cada tipo, no desenhar e no redimensionar (04-experiencia 2.4). */
export const MINIMO_BLOCO: Record<Bloco['tipo'], { l: number; a: number }> = {
  sticky: { l: 80, a: 80 },
  forma: { l: 80, a: 48 },
  texto: { l: 120, a: 40 },
  frame: { l: 240, a: 160 },
}

/** Ate quantos px de tela o arrasto ainda e um clique (cria no tamanho padrao). */
export const CLIQUE_DESENHO = 6

interface Ponto {
  x: number
  y: number
}

/** O arrasto andou tao pouco na tela que vale como clique. */
export const ehClique = (inicio: Ponto, fim: Ponto): boolean =>
  Math.abs(fim.x - inicio.x) <= CLIQUE_DESENHO && Math.abs(fim.y - inicio.y) <= CLIQUE_DESENHO

/**
 * Caixa do bloco novo, em coordenadas da lousa. Clique: tamanho padrao, centrado no ponto (o texto nasce com o
 * canto no ponto, para o cursor ficar onde se clicou). Arrasto: a caixa entre os dois pontos, em qualquer
 * direcao, nunca menor que o minimo do tipo (cresce para o lado em que se arrastou).
 */
export function caixaDesenhada(tipo: TipoBlocoNovo, inicio: Ponto, fim: Ponto, clique: boolean): Caixa {
  if (clique) {
    const { largura, altura } = TAMANHO_NOVO[tipo]
    if (tipo === 'texto') return { x: Math.round(inicio.x), y: Math.round(inicio.y), largura, altura }
    return { x: Math.round(inicio.x - largura / 2), y: Math.round(inicio.y - altura / 2), largura, altura }
  }
  const min = MINIMO_BLOCO[tipo]
  const largura = Math.max(Math.abs(fim.x - inicio.x), min.l)
  const altura = Math.max(Math.abs(fim.y - inicio.y), min.a)
  const x = fim.x < inicio.x ? inicio.x - largura : inicio.x
  const y = fim.y < inicio.y ? inicio.y - altura : inicio.y
  return { x: Math.round(x), y: Math.round(y), largura: Math.round(largura), altura: Math.round(altura) }
}
