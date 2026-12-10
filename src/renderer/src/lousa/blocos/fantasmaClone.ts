// Fantasma do clone (F15b): onde o bloco igual vai nascer quando se clica numa bolinha. Puro; a tela e a BolinhasBloco.
import type { Bloco } from '../../../../shared/blocos'
import { caixaDoClone, type Lado } from './novoConector'

/** A dica escura que acompanha o fantasma. */
export const DICA_CLONE = 'Clique: cria um igual ao lado, já ligado'

/** O retangulo do clone em relacao ao canto de cima da esquerda do bloco de origem (unidades da lousa). */
export interface Fantasma {
  dx: number
  dy: number
  largura: number
  altura: number
}

/**
 * A caixa onde o clone nasce, pelo mesmo calculo que o clique usa (`caixaDoClone`: um vao para o lado, pulando
 * o que ja estiver no lugar). Frame nao clona e bloco que nao existe tambem nao: nada de fantasma.
 */
export function fantasmaDoClone(blocos: readonly Bloco[], origemId: string, lado: Lado): Fantasma | null {
  const origem = blocos.find((b) => b.id === origemId)
  if (!origem || origem.tipo === 'frame') return null
  const c = caixaDoClone({ versao: 1, blocos: [...blocos], conectores: [] }, origem, lado)
  return { dx: c.x - origem.caixa.x, dy: c.y - origem.caixa.y, largura: c.largura, altura: c.altura }
}
