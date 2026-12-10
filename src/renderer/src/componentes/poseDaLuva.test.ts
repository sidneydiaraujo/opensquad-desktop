import { describe, expect, it } from 'vitest'
import { fraseDaAbertura, poseDaLuva, quadrosComSono } from './poseDaLuva'

describe('poseDaLuva', () => {
  it('sem quadro: aberta e girando (o app esta acordado)', () => {
    expect(poseDaLuva([])).toEqual({ forma: 'aberta', gira: true })
  })

  it('algum acordado: aberta e girando', () => {
    expect(poseDaLuva([{ dormindo: false }])).toEqual({ forma: 'aberta', gira: true })
    expect(poseDaLuva([{ dormindo: true }, { dormindo: false }])).toEqual({ forma: 'aberta', gira: true })
  })

  it('todos dormindo: fechada e parada', () => {
    expect(poseDaLuva([{ dormindo: true }])).toEqual({ forma: 'fechada', gira: false })
    expect(poseDaLuva([{ dormindo: true }, { dormindo: true }, { dormindo: true }])).toEqual({ forma: 'fechada', gira: false })
  })
})

describe('quadrosComSono', () => {
  const quadros = [{ id: 'a', dormindo: true }, { id: 'b' }, { id: 'c', dormindo: false }]

  it('sem aviso vale o salvo no quadro', () => {
    expect(quadrosComSono(quadros, new Map())).toEqual([{ dormindo: true }, { dormindo: false }, { dormindo: false }])
  })

  it('o aviso mais novo vale mais que o salvo (dormiu agora, acordou agora)', () => {
    const vivo = new Map([
      ['a', false],
      ['b', true],
    ])
    expect(quadrosComSono(quadros, vivo)).toEqual([{ dormindo: false }, { dormindo: true }, { dormindo: false }])
  })

  it('aviso de quadro que nao existe mais e ignorado', () => {
    expect(quadrosComSono(quadros, new Map([['x', true]]))).toHaveLength(3)
  })
})

describe('fraseDaAbertura', () => {
  it('diz so o que e verdade em cada caso', () => {
    expect(fraseDaAbertura(null)).toBe('Procurando seus quadros salvos')
    expect(fraseDaAbertura(0)).toBe('Lousa em branco, pronta para o primeiro quadro')
    expect(fraseDaAbertura(1)).toBe('Voltando 1 quadro onde parou')
    expect(fraseDaAbertura(4)).toBe('Voltando 4 quadros onde pararam')
  })
})
