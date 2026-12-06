import { describe, expect, it } from 'vitest'
import type { Bloco } from '../blocos'
import { contem, dentroDoFrame } from './geometria'

const base = (id: string, caixa: Bloco['caixa']) => ({ id, caixa, z: 0, rev: 0, origem: { de: 'usuario' as const } })
const sticky = (id: string, x: number, y: number, [largura, altura] = [100, 80]): Bloco => ({
  ...base(id, { x, y, largura, altura }), tipo: 'sticky', texto: '', cor: 'amarelo',
})
const frame = (id: string, x: number, y: number, [largura, altura]: [number, number]): Bloco => ({
  ...base(id, { x, y, largura, altura }), tipo: 'frame', titulo: id, cor: 'cinza',
})

describe('contem', () => {
  const f = { x: 0, y: 0, largura: 100, altura: 100 }
  it('a propria caixa cabe (borda inclusive)', () => expect(contem(f, f)).toBe(true))
  it('passou 1 px de qualquer lado: nao cabe', () => {
    expect(contem(f, { x: 1, y: 0, largura: 100, altura: 10 })).toBe(false)
    expect(contem(f, { x: 0, y: -1, largura: 10, altura: 10 })).toBe(false)
  })
})

describe('dentroDoFrame', () => {
  const f = frame('f', 0, 0, [500, 400])
  it('conta quem esta inteiro dentro, borda inclusive', () => {
    expect(dentroDoFrame(f, [sticky('a', 0, 0), sticky('b', 400, 320)])).toEqual(['a', 'b'])
  })
  it('1 px para fora nao esta dentro', () => {
    expect(dentroDoFrame(f, [sticky('a', 401, 0), sticky('b', -1, 0), sticky('c', 0, 321)])).toEqual([])
  })
  it('frame dentro de frame: leva o frame menor e o que esta dentro dele', () => {
    const menor = frame('m', 100, 100, [300, 200])
    expect(dentroDoFrame(f, [menor, sticky('x', 150, 150)]).sort()).toEqual(['m', 'x'])
    expect(dentroDoFrame(menor, [f, menor, sticky('x', 150, 150)])).toEqual(['x'])
  })
  it('nao devolve o proprio frame', () => {
    expect(dentroDoFrame(f, [f])).toEqual([])
  })
})
