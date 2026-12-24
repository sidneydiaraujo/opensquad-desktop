// Por onde a seta puxada passa (Fatia 49), em relacao as duas pontas. Puro: a tela desenha e o "Organizar" desvia.
import type { Dobra } from '../blocos'

export interface Ponto {
  x: number
  y: number
}

/** O ponto da dobra na lousa. A base e o centro das duas pontas: nao muda quando a seta troca de lado. */
export function pontoDaDobra(a: Ponto, b: Ponto, dobra: Dobra): Ponto {
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const compr = Math.hypot(dx, dy) || 1
  return { x: a.x + dx * dobra.ao - (dy / compr) * dobra.fora, y: a.y + dy * dobra.ao + (dx / compr) * dobra.fora }
}

/** A dobra que faz a linha passar em `p`; quase na linha reta (menos de `imã` px) = nenhuma. */
export function dobraDoPonto(a: Ponto, b: Ponto, p: Ponto, ima = 0): Dobra | null {
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const compr = Math.hypot(dx, dy)
  if (compr < 1) return null
  const [px, py] = [p.x - a.x, p.y - a.y]
  const fora = (px * -dy + py * dx) / compr
  const ao = (px * dx + py * dy) / (compr * compr)
  if (Math.abs(fora) < ima && ao > 0 && ao < 1) return null
  return { ao: Math.min(20, Math.max(-20, Math.round(ao * 1000) / 1000)), fora: Math.round(fora) }
}
