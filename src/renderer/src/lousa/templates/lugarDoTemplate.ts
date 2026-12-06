// Onde um template entra na lousa (T41.3). Puro: centrado na vista; se cair em cima de um quadro de terminal,
// vai para o lugar livre mais perto (os blocos podem ficar por cima de outros blocos, como na colagem).
import { lugarLivre } from '../../../../shared/lugar'
import type { Caixa, Posicao } from '../../../../shared/model'

export function lugarDoTemplate(
  centroDaVista: Posicao,
  tamanho: { largura: number; altura: number },
  quadros: Caixa[],
): Posicao {
  const desejada = {
    x: Math.round(centroDaVista.x - tamanho.largura / 2),
    y: Math.round(centroDaVista.y - tamanho.altura / 2),
  }
  return lugarLivre(quadros, desejada, tamanho)
}
