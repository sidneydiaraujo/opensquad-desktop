// Cor de um bloco no minimapa (T38.7): a cor dele a 60%; texto (sem cor) fica no cinza-azulado de antes. Puro.
import type { Bloco } from '../../../../shared/blocos'

const SEM_COR = '#3d4a5c'

/** Vai no `style.fill` do SVG do minimapa: ali `var()` e `color-mix()` funcionam. */
export function corNoMapa(bloco: Bloco | undefined): string {
  if (!bloco || !('cor' in bloco)) return SEM_COR
  return `color-mix(in srgb, var(--bloco-${bloco.cor}) 60%, transparent)`
}
