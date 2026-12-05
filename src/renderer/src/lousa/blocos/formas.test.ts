import { describe, expect, it } from 'vitest'
import { FORMAS } from '../../../../shared/blocos'
import { areaTexto, caminhoForma } from './formas'

const numeros = (caminho: string): number[] => (caminho.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)

type Ponto = [number, number]
/** Onde cada comando deixa a caneta (Z nao move: fica de fora). */
const PROXIMO: Record<string, (v: number[], p: Ponto) => Ponto> = {
  M: (v) => [v[0] ?? NaN, v[1] ?? NaN],
  L: (v) => [v[0] ?? NaN, v[1] ?? NaN],
  H: (v, p) => [v[0] ?? NaN, p[1]],
  V: (v, p) => [p[0], v[0] ?? NaN],
  A: (v) => [v[5] ?? NaN, v[6] ?? NaN], // o fim do arco
}

/** Os pontos por onde o caminho passa (M, L, H, V e o fim de cada A). */
function pontos(caminho: string): Ponto[] {
  const saida: Ponto[] = []
  let p: Ponto = [0, 0]
  for (const [, cmd, args] of caminho.matchAll(/([MLHVAZ])([^MLHVAZ]*)/g)) {
    const proximo = PROXIMO[cmd ?? '']
    if (!proximo) continue
    p = proximo((args ?? '').trim().split(/\s+/).filter(Boolean).map(Number), p)
    saida.push(p)
  }
  return saida
}

describe('caminhoForma', () => {
  for (const forma of FORMAS) {
    for (const [l, a] of [[200, 120], [80, 48], [8, 8], [600, 40]] as const) {
      it(`${forma} ${l}x${a}: fechado, sem NaN, dentro da caixa`, () => {
        const c = caminhoForma(forma, l, a)
        expect(c).toMatch(/^M /)
        expect(c).toContain('Z')
        expect(c).not.toMatch(/NaN|Infinity/)
        expect(numeros(c).every((v) => v >= 0)).toBe(true)
        const ps = pontos(c)
        expect(ps.length).toBeGreaterThanOrEqual(3) // a elipse: M e dois arcos
        for (const [px, py] of ps) {
          expect(px).toBeGreaterThanOrEqual(0)
          expect(px).toBeLessThanOrEqual(l)
          expect(py).toBeGreaterThanOrEqual(0)
          expect(py).toBeLessThanOrEqual(a)
        }
      })
    }
  }
  it('folga maior que a caixa nao sai para fora', () => {
    for (const v of numeros(caminhoForma('retangulo', 8, 8, 50))) expect(v).toBeGreaterThanOrEqual(0)
  })
})

describe('areaTexto', () => {
  const area = (forma: (typeof FORMAS)[number], l = 200, a = 120) => {
    const r = areaTexto(forma, l, a)
    return r.largura * r.altura
  }
  it('losango e elipse tem menos area que o retangulo', () => {
    expect(area('losango')).toBeLessThan(area('retangulo'))
    expect(area('elipse')).toBeLessThan(area('retangulo'))
    expect(area('losango')).toBeLessThan(area('elipse'))
  })
  it('fica dentro da caixa em toda forma, inclusive 8x8', () => {
    for (const forma of FORMAS) {
      for (const [l, a] of [[200, 120], [8, 8]] as const) {
        const r = areaTexto(forma, l, a)
        expect(Number.isFinite(r.x + r.y + r.largura + r.altura)).toBe(true)
        expect(r.largura).toBeGreaterThanOrEqual(0)
        expect(r.altura).toBeGreaterThanOrEqual(0)
        expect(r.x).toBeGreaterThanOrEqual(0)
        expect(r.y).toBeGreaterThanOrEqual(0)
        expect(r.x + r.largura).toBeLessThanOrEqual(l)
        expect(r.y + r.altura).toBeLessThanOrEqual(a)
      }
    }
  })
  it('o texto do cilindro desce para fugir da tampa', () => {
    const r = areaTexto('cilindro', 200, 120)
    expect(r.y + r.altura / 2).toBeGreaterThan(60)
  })
})
