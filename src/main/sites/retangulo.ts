// Onde a view do site fica em cima da tela. A tela nao e confiavel: so numeros finitos e dentro do razoavel. Puro.
import type { RetanguloSite } from '../../shared/ipcSite'

/** Numero finito entre `min` e `max` (inclusive); NaN e Infinity nunca passam. */
const entre = (n: unknown, min: number, max: number): boolean => typeof n === 'number' && n >= min && n <= max

export function retanguloValido(r: unknown): r is RetanguloSite {
  if (!r || typeof r !== 'object') return false
  const { x, y, largura, altura } = r as Record<string, unknown>
  return entre(x, -20000, 20000) && entre(y, -20000, 20000) && entre(largura, 1, 10000) && entre(altura, 1, 10000)
}

export const ZOOM_MIN = 0.25
export const ZOOM_MAX = 3

/** O zoom preso entre 0,25 e 3; null se nao for um numero finito. */
export function zoomValido(z: unknown): number | null {
  return typeof z === 'number' && Number.isFinite(z) ? Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) : null
}
