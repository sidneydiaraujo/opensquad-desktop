import { describe, expect, it } from 'vitest'
import { DIRECOES, organizar, type ArestaEsquema, type NoEsquema } from './organizar'

const caixa = (id: string): NoEsquema => ({ id, largura: 100, altura: 50 })
const seta = (de: string, para: string, i = `${de}-${para}`): ArestaEsquema => ({ id: i, de, para })
const batem = (nos: NoEsquema[], l: Map<string, { x: number; y: number }>): boolean =>
  nos.some((a, i) =>
    nos.slice(i + 1).some((b) => {
      const [p, q] = [l.get(a.id)!, l.get(b.id)!]
      return p.x < q.x + b.largura && q.x < p.x + a.largura && p.y < q.y + b.altura && q.y < p.y + a.altura
    }),
  )

describe('organizar', () => {
  it('nenhum bloco encosta em outro, em 450 desenhos sorteados nas tres direcoes', () => {
    let s = 7
    const sorte = (n: number): number => (s = (s * 48271) % 2147483647) % n
    for (let rodada = 0; rodada < 150; rodada++) {
      const n = 1 + sorte(30)
      const nos = Array.from({ length: n }, (_, i) => ({ id: `n${i}`, largura: 80 + sorte(240), altura: 40 + sorte(200) }))
      const setas = Array.from({ length: sorte(n * 2) }, (_, i) => seta(`n${sorte(n)}`, `n${sorte(n)}`, `s${i}`))
      for (const direcao of DIRECOES) {
        const { lugar } = organizar(nos, setas, { direcao })
        expect(lugar.size).toBe(n)
        expect([...lugar.values()].every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true)
        expect(batem(nos, lugar), `${direcao}, rodada ${rodada}`).toBe(false)
      }
    }
  })
  it('o pai fica no meio dos filhos, e os filhos depois dele', () => {
    const { lugar } = organizar(['p', 'a', 'b', 'c'].map(caixa), ['a', 'b', 'c'].map((f) => seta('p', f)))
    expect(lugar.get('p')!.y).toBe(lugar.get('b')!.y)
    expect(lugar.get('a')!.x).toBeGreaterThan(lugar.get('p')!.x)
    const baixo = organizar(['p', 'a'].map(caixa), [seta('p', 'a')], { direcao: 'baixo' }).lugar
    expect(baixo.get('a')!.y).toBeGreaterThan(baixo.get('p')!.y)
  })
  it('mapa: a raiz tem filhos dos dois lados', () => {
    const { lugar } = organizar(['r', 'a', 'b', 'c', 'd'].map(caixa), ['a', 'b', 'c', 'd'].map((f) => seta('r', f)), { direcao: 'mapa' })
    const r = lugar.get('r')!.x
    const lados = ['a', 'b', 'c', 'd'].map((i) => Math.sign(lugar.get(i)!.x - r))
    expect(lados.filter((l) => l === 1)).toHaveLength(2)
    expect(lados.filter((l) => l === -1)).toHaveLength(2)
  })
  it('circulo e corrente de 1500 blocos nao travam', () => {
    expect(organizar(['a', 'b'].map(caixa), [seta('a', 'b'), seta('b', 'a')]).lugar.size).toBe(2)
    const n = 1500
    const longa = organizar(Array.from({ length: n }, (_, i) => caixa(`n${i}`)), Array.from({ length: n - 1 }, (_, i) => seta(`n${i}`, `n${i + 1}`)))
    expect(longa.lugar.size).toBe(n)
  })
})
