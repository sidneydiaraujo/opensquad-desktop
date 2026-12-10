import { describe, expect, it } from 'vitest'
import { retanguloValido, zoomValido } from './retangulo'

describe('retanguloValido', () => {
  it('numeros finitos dentro dos limites', () => {
    expect(retanguloValido({ x: 10, y: 20, largura: 300, altura: 200 })).toBe(true)
    expect(retanguloValido({ x: -20000, y: 20000, largura: 1, altura: 10000 })).toBe(true)
    expect(retanguloValido({ x: 0.5, y: 0.5, largura: 99.5, altura: 40.25 })).toBe(true)
  })

  it('fora dos limites ou nao numerico nao passa', () => {
    const base = { x: 0, y: 0, largura: 100, altura: 100 }
    expect(retanguloValido({ ...base, largura: 0 })).toBe(false)
    expect(retanguloValido({ ...base, altura: 10001 })).toBe(false)
    expect(retanguloValido({ ...base, x: -20001 })).toBe(false)
    expect(retanguloValido({ ...base, y: 20001 })).toBe(false)
    expect(retanguloValido({ ...base, x: NaN })).toBe(false)
    expect(retanguloValido({ ...base, y: Infinity })).toBe(false)
    expect(retanguloValido({ ...base, largura: '100' })).toBe(false)
    expect(retanguloValido({ x: 0, y: 0, largura: 100 })).toBe(false)
    expect(retanguloValido(null)).toBe(false)
    expect(retanguloValido('x')).toBe(false)
    expect(retanguloValido(undefined)).toBe(false)
  })
})

describe('zoomValido', () => {
  it('prende entre 0,25 e 3', () => {
    expect(zoomValido(1)).toBe(1)
    expect(zoomValido(0.01)).toBe(0.25)
    expect(zoomValido(50)).toBe(3)
    expect(zoomValido(-2)).toBe(0.25)
  })

  it('nao finito vira null', () => {
    expect(zoomValido(NaN)).toBeNull()
    expect(zoomValido(Infinity)).toBeNull()
    expect(zoomValido('1')).toBeNull()
    expect(zoomValido(undefined)).toBeNull()
  })
})
