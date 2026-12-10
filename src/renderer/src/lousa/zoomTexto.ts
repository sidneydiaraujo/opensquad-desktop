// Texto do controle de zoom (F10): o zoom do React Flow (1 = 100%) como porcentagem inteira. Puro.

/** `0.74` vira "74%". Valor que nao e numero finito positivo (nao deveria acontecer) volta a "100%". */
export function textoZoom(zoom: number): string {
  if (!Number.isFinite(zoom) || zoom <= 0) return '100%'
  return `${Math.round(zoom * 100)}%`
}
