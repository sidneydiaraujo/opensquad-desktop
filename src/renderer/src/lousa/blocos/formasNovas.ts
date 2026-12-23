// As formas da Fatia 52 e o contorno de todas as formas de lados retos. Puro. Os pontos valem de 0 a 1 na caixa; quem
// depende da proporcao (seta, hexagono) calcula com a largura e a altura.
import type { TipoForma } from '../../../../shared/blocos'

export type P = readonly [number, number]

const estrela: P[] = Array.from({ length: 10 }, (_, i) => {
  const raio = i % 2 === 0 ? 1 : 0.46
  const angulo = -Math.PI / 2 + (i * Math.PI) / 5
  // a estrela de 5 pontas nao enche o quadrado: estica ate encostar nos quatro lados
  return [0.5 + (raio * Math.cos(angulo)) / (2 * 0.95106), (raio * Math.sin(angulo) + 1) / 1.80902] as const
})

/** Nuvem: vertices dos gomos, no sentido do relogio, a partir de baixo a esquerda; entre eles, arcos. */
export const NUVEM: readonly P[] = [[0.2, 0.96], [0.08, 0.54], [0.28, 0.2], [0.6, 0.1], [0.86, 0.32], [0.92, 0.74], [0.74, 0.96]]

const FIXAS: Partial<Record<TipoForma, readonly P[]>> = {
  losango: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]],
  paralelogramo: [[0.2, 0], [1, 0], [0.8, 1], [0, 1]],
  triangulo: [[0.5, 0], [1, 1], [0, 1]],
  pentagono: [[0.5, 0], [1, 0.382], [0.809, 1], [0.191, 1], [0, 0.382]],
  trapezio: [[0.2, 0], [0.8, 0], [1, 1], [0, 1]],
  cruz: [[0.32, 0], [0.68, 0], [0.68, 0.32], [1, 0.32], [1, 0.68], [0.68, 0.68], [0.68, 1], [0.32, 1], [0.32, 0.68], [0, 0.68], [0, 0.32], [0.32, 0.32]],
  estrela,
  // so para a seta saber onde encostar: o desenho tem curvas
  documento: [[0, 0], [1, 0], [1, 0.88], [0.75, 0.76], [0.5, 0.88], [0.25, 1], [0, 0.88]],
  balao: [[0, 0], [1, 0], [1, 0.8], [0.42, 0.8], [0.22, 1], [0.22, 0.8], [0, 0.8]],
  nuvem: [[0.2, 0.96], [0.03, 0.74], [0.08, 0.54], [0.1, 0.32], [0.28, 0.2], [0.42, 0.07], [0.6, 0.1], [0.78, 0.15], [0.86, 0.32], [0.99, 0.52], [0.92, 0.74], [0.88, 0.9], [0.74, 0.96]],
}

/** Os cantos da forma em px, numa caixa w x h; null = nao tem lados retos (ou a caixa ja e o contorno). */
export function cantosDaForma(forma: TipoForma, w: number, h: number): P[] | null {
  if (forma === 'hexagono') {
    const d = Math.min(w * 0.2, h * 0.58)
    return [[d, 0], [w - d, 0], [w, h / 2], [w - d, h], [d, h], [0, h / 2]]
  }
  if (forma === 'seta') {
    const x = w - Math.min(w * 0.45, h * 0.6)
    return [[0, h * 0.25], [x, h * 0.25], [x, 0], [w, h / 2], [x, h], [x, h * 0.75], [0, h * 0.75]]
  }
  return FIXAS[forma]?.map(([x, y]) => [x * w, y * h] as const) ?? null
}

/** O retangulo do texto nas formas novas: quanto da largura e da altura, e quanto desce (fracao da altura). */
export const AREA_NOVA: Partial<Record<TipoForma, { w: number; h: number; dy: number }>> = {
  triangulo: { w: 0.5, h: 0.5, dy: 0.25 },
  pentagono: { w: 0.7, h: 0.66, dy: 0.08 },
  trapezio: { w: 0.66, h: 1, dy: 0 },
  estrela: { w: 0.46, h: 0.4, dy: 0.05 },
  cruz: { w: 1, h: 0.36, dy: 0 },
  seta: { w: 0.8, h: 0.5, dy: 0 },
  nuvem: { w: 0.7, h: 0.6, dy: 0.04 },
  documento: { w: 1, h: 0.76, dy: -0.12 },
  balao: { w: 1, h: 0.8, dy: -0.1 },
}
