import { Position } from '@xyflow/react'
import { describe, expect, it } from 'vitest'
import { ladoMaisPerto, pontasFlutuantes, pontoNoLado, type Retangulo } from './pontas'

const caixa = (cx: number, cy: number, largura = 100, altura = 100): Retangulo => ({ cx, cy, largura, altura })

describe('ladoMaisPerto (T39.2)', () => {
  it('para a direita: sai pela direita e chega pela esquerda', () => {
    const a = caixa(0, 0)
    const b = caixa(300, 20)
    expect(ladoMaisPerto(a, b)).toBe('direita')
    expect(ladoMaisPerto(b, a)).toBe('esquerda')
  })

  it('para acima: sai por cima e chega por baixo', () => {
    const a = caixa(0, 0)
    const b = caixa(-20, -300)
    expect(ladoMaisPerto(a, b)).toBe('cima')
    expect(ladoMaisPerto(b, a)).toBe('baixo')
  })

  it('diagonal exata decide sempre o lado horizontal (sem pisca-pisca)', () => {
    const a = caixa(0, 0)
    expect(ladoMaisPerto(a, caixa(200, 200))).toBe('direita')
    expect(ladoMaisPerto(a, caixa(-200, -200))).toBe('esquerda')
    expect(ladoMaisPerto(a, caixa(-200, 200))).toBe('esquerda')
    for (let i = 0; i < 5; i++) expect(ladoMaisPerto(a, caixa(200, -200))).toBe('direita')
  })

  it('caixa larga e baixa (quadro 900x500) com o outro quase em cima escolhe cima, nao direita', () => {
    const quadro = caixa(0, 0, 900, 500)
    // pelo angulo puro seria direita (dx 400 > dy 350); pela proporcao da caixa, e cima
    expect(ladoMaisPerto(quadro, caixa(400, -350))).toBe('cima')
    expect(ladoMaisPerto(quadro, caixa(500, -100))).toBe('direita')
  })

  it('retangulos sobrepostos (mesmo centro) nao dao NaN e decidem um lado', () => {
    const a = caixa(10, 10)
    expect(ladoMaisPerto(a, caixa(10, 10))).toBe('direita')
    const p = pontasFlutuantes(a, caixa(10, 10, 50, 50))
    for (const v of [p.sx, p.sy, p.tx, p.ty]) expect(Number.isFinite(v)).toBe(true)
  })

  it('caixa de largura 0 nao quebra', () => {
    const fina = caixa(0, 0, 0, 100)
    expect(ladoMaisPerto(fina, caixa(300, 0))).toBe('direita')
    expect(ladoMaisPerto(fina, caixa(0, -300))).toBe('cima')
    const p = pontasFlutuantes(fina, caixa(0, 0, 0, 0))
    for (const v of [p.sx, p.sy, p.tx, p.ty]) expect(Number.isFinite(v)).toBe(true)
  })
})

describe('pontoNoLado (T39.2)', () => {
  const r = caixa(100, 50, 200, 80)
  it('meio de cada lado, 2 px para fora por padrao', () => {
    expect(pontoNoLado(r, 'cima')).toEqual({ x: 100, y: 8 })
    expect(pontoNoLado(r, 'baixo')).toEqual({ x: 100, y: 92 })
    expect(pontoNoLado(r, 'esquerda')).toEqual({ x: -2, y: 50 })
    expect(pontoNoLado(r, 'direita')).toEqual({ x: 202, y: 50 })
  })

  it('folga 0 fica na borda', () => {
    expect(pontoNoLado(r, 'direita', 0)).toEqual({ x: 200, y: 50 })
  })
})

describe('pontasFlutuantes (T39.2)', () => {
  it('pontos e Position de cada lado', () => {
    expect(pontasFlutuantes(caixa(0, 0), caixa(300, 0))).toEqual({
      sx: 52,
      sy: 0,
      sPos: Position.Right,
      tx: 248,
      ty: 0,
      tPos: Position.Left,
    })
    const v = pontasFlutuantes(caixa(0, 0), caixa(0, 300))
    expect([v.sPos, v.tPos]).toEqual([Position.Bottom, Position.Top])
    expect([v.sy, v.ty]).toEqual([52, 248])
  })
})
