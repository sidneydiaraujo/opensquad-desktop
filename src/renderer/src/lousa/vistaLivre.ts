// A vista se corrige sozinha ao abrir o app (F8c): o topo (3 ilhas, y 14 a 58) e a barra vertical (x 14 a 58)
// flutuam por cima da lousa; quem deixou quadros perto do canto os veria por baixo deles. Funcao pura.
import type { Caixa, Viewport } from '../../../shared/model'

/** Area livre: depois da barra (58 + 16) e do topo (60 + 14), em px de tela. */
export const AREA_LIVRE = { esquerda: 74, topo: 74 }

export interface Tela {
  largura: number
  altura: number
}

/** Quanto mover num eixo: o menor inicio (em px de tela) dos quadros visiveis que comecam embaixo da barra/topo. */
function passo(inicios: { inicio: number; tamanho: number }[], limite: number): number {
  // um quadro bem fora (alem de metade do tamanho) foi deixado la de proposito: a lousa e uma mesa grande
  const sob = inicios.filter((q) => q.inicio >= -q.tamanho / 2 && q.inicio < limite).map((q) => q.inicio)
  return sob.length === 0 ? 0 : Math.max(0, limite - Math.min(...sob))
}

/**
 * Devolve a vista andando o minimo para os quadros visiveis sairem de baixo do topo e da barra; o zoom nao muda.
 * Sem quadro visivel (ou nenhum embaixo), devolve a mesma vista (o `enquadrarSeSumiu` cuida do resto).
 */
export function vistaSemEsconder(vista: Viewport, caixas: Caixa[], tela: Tela): Viewport {
  const { x, y, zoom } = vista
  const naTela = caixas
    .map((c) => ({ x: c.x * zoom + x, y: c.y * zoom + y, l: c.largura * zoom, a: c.altura * zoom }))
    .filter((c) => c.x < tela.largura && c.x + c.l > 0 && c.y < tela.altura && c.y + c.a > 0)
  const dx = passo(naTela.map((c) => ({ inicio: c.x, tamanho: c.l })), AREA_LIVRE.esquerda)
  const dy = passo(naTela.map((c) => ({ inicio: c.y, tamanho: c.a })), AREA_LIVRE.topo)
  return dx === 0 && dy === 0 ? vista : { x: x + dx, y: y + dy, zoom }
}

/**
 * A lousa passou a comecar em outro lugar da janela (gaveta fixa ou solta): anda o `x` da vista pelo que ela ganhou
 * ou perdeu, e os quadros ficam no mesmo ponto da tela.
 */
export const vistaDepoisDeMudarEsquerda = (vista: Viewport, antes: number, depois: number): Viewport =>
  antes === depois ? vista : { ...vista, x: vista.x + antes - depois }
