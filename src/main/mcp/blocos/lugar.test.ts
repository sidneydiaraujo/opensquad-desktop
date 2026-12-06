import { describe, expect, it } from 'vitest'
import type { Caixa } from '../../../shared/blocos'
import { cruzam, FAIXA_TITULO, FOLGA, lugarLivre } from './lugar'

const T = { largura: 400, altura: 300 }
const caixaEm = (p: { x: number; y: number }): Caixa => ({ ...p, ...T })
const comFolga = (c: Caixa): Caixa => ({ x: c.x - FOLGA, y: c.y - FOLGA - FAIXA_TITULO, largura: c.largura + 2 * FOLGA, altura: c.altura + 2 * FOLGA + FAIXA_TITULO })

describe('lugarLivre', () => {
  const quadro: Caixa = { x: 0, y: 0, largura: 600, altura: 400 }

  it('lousa vazia: a direita da ancora', () => {
    const p = lugarLivre([quadro], T, quadro)
    expect(p).toEqual({ x: 600 + 2 * FOLGA, y: 0 })
  })

  it('nao cobre bloco nem quadro, com folga e faixa do titulo', () => {
    const ocupados: Caixa[] = [quadro, { x: 700, y: 0, largura: 200, altura: 200 }, { x: 0, y: 450, largura: 600, altura: 400 }]
    const c = caixaEm(lugarLivre(ocupados, T, quadro))
    for (const o of ocupados) expect(cruzam(comFolga(c), o)).toBe(false)
  })

  it('tudo cheio em volta: cai abaixo de tudo', () => {
    const parede: Caixa = { x: -20_000, y: -20_000, largura: 40_000, altura: 30_000 }
    const p = lugarLivre([parede], T, quadro)
    expect(p.y).toBeGreaterThan(parede.y + parede.altura)
    expect(cruzam(comFolga(caixaEm(p)), parede)).toBe(false)
  })
})

describe('cruzam', () => {
  it('encostar nao e cruzar', () => {
    expect(cruzam({ x: 0, y: 0, largura: 10, altura: 10 }, { x: 10, y: 0, largura: 10, altura: 10 })).toBe(false)
    expect(cruzam({ x: 0, y: 0, largura: 10, altura: 10 }, { x: 9, y: 9, largura: 10, altura: 10 })).toBe(true)
  })
})
