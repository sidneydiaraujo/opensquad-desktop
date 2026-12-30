import { useStore } from '@xyflow/react'
import type { Bloco } from '../../../../shared/blocos'
import { alinhamentoDe } from './alinhar'

/** Altura do titulo do frame em px da lousa: a letra, o respiro dela, a borda do campo e o vao ate a moldura. */
const alturaDoTitulo = (escala: number): number => 12 * escala * 1.35 + 14

/**
 * Quanto a barra sobe (px da lousa) para nao cobrir o titulo de um frame escolhido (Fatia 55). O titulo mora acima da
 * caixa; so conta o de quem esta no topo da selecao. Puro.
 */
export function vaoDoTitulo(blocos: readonly Bloco[]): number {
  if (!blocos.some((b) => b.tipo === 'frame')) return 0
  const topo = Math.min(...blocos.map((b) => b.caixa.y))
  return Math.max(0, ...blocos.map((b) => (b.tipo === 'frame' && alinhamentoDe(b).v === 'cima' ? alturaDoTitulo(b.escala ?? 1) - (b.caixa.y - topo) : 0)))
}

/** O mesmo em px de tela: a barra nao muda de tamanho com o zoom, o titulo muda. */
export function useVaoDoTitulo(blocos: readonly Bloco[]): number {
  const vao = vaoDoTitulo(blocos)
  return useStore((s) => (vao === 0 ? 0 : Math.round(vao * s.transform[2])))
}
