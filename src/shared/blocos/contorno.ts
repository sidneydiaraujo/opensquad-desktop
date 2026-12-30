// A linha em volta da forma e do frame (Fatia 55): o que cada tipo faz sem os campos e as medidas em px da lousa. Puro.
import type { Bloco, Espessura, Traco } from '../blocos'

export interface ContornoDoBloco {
  traco: Traco
  espessura: Espessura
}

/** O que cada tipo ja desenhava antes dos campos existirem. */
export const CONTORNO_PADRAO: Record<'forma' | 'frame', ContornoDoBloco> = {
  forma: { traco: 'cheio', espessura: 'media' },
  frame: { traco: 'tracejado', espessura: 'fina' },
}

export const PX_CONTORNO: Record<Espessura, number> = { fina: 1, media: 2, grossa: 4 }

/** O contorno que se ve; null para quem nao tem (sticky e texto). */
export function contornoDoBloco(b: Bloco): ContornoDoBloco | null {
  if (b.tipo !== 'forma' && b.tipo !== 'frame') return null
  const padrao = CONTORNO_PADRAO[b.tipo]
  return { traco: b.bordaTraco ?? padrao.traco, espessura: b.bordaEspessura ?? padrao.espessura }
}

/** O tracejado em px, para SVG e canvas; [] = linha cheia. O pontilhado pede ponta redonda. */
export function riscos({ traco, espessura }: ContornoDoBloco): number[] {
  const px = PX_CONTORNO[espessura]
  if (traco === 'cheio') return []
  return traco === 'tracejado' ? [4 * px, 3 * px] : [0, 2.5 * px]
}
