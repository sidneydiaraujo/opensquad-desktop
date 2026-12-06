import type { NodeChange } from '@xyflow/react'
import { describe, expect, it } from 'vitest'
import type { Bloco } from '../../../../shared/blocos'
import type { NoLousa } from '../nos'
import { comFilhosDoFrame, dentroDoFrame, ordemDosFrames } from './frames'

const base = (id: string, caixa: Bloco['caixa']) => ({ id, caixa, z: 0, rev: 0, origem: { de: 'usuario' as const } })
const sticky = (id: string, x: number, y: number, [largura, altura] = [100, 80]): Bloco => ({
  ...base(id, { x, y, largura, altura }), tipo: 'sticky', texto: '', cor: 'amarelo',
})
const frame = (id: string, x: number, y: number, [largura, altura]: [number, number]): Bloco => ({
  ...base(id, { x, y, largura, altura }), tipo: 'frame', titulo: id, cor: 'cinza',
})
const no = (b: Bloco): NoLousa => ({ id: b.id, type: 'bloco', position: { x: b.caixa.x, y: b.caixa.y }, data: { bloco: b, acoes: { salvarTexto: () => undefined }, recarga: 0 } })
const mover = (id: string, x: number, y: number, dragging = true): NodeChange<NoLousa> => ({ type: 'position', id, position: { x, y }, dragging })
const posDe = (m: NodeChange<NoLousa>[], id: string) => {
  const c = m.find((x) => x.type === 'position' && x.id === id)
  return c && c.type === 'position' ? c.position : undefined
}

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

describe('comFilhosDoFrame', () => {
  const f = frame('f', 0, 0, [500, 400])
  const a = sticky('a', 10, 10)
  const b = sticky('b', 200, 100)
  const nos = [f, a, b].map(no)
  const filhos = new Map([['f', ['a', 'b']]])

  it('os de dentro andam o mesmo delta e herdam o dragging', () => {
    const r = comFilhosDoFrame([mover('f', 30, -5)], nos, filhos)
    expect(posDe(r, 'a')).toEqual({ x: 40, y: 5 })
    expect(posDe(r, 'b')).toEqual({ x: 230, y: 95 })
    expect(r.filter((m) => m.type === 'position' && m.dragging === true)).toHaveLength(3)
    const fim = comFilhosDoFrame([mover('f', 30, -5, false)], nos, filhos)
    expect(fim.filter((m) => m.type === 'position' && m.dragging === false)).toHaveLength(3)
  })
  it('filho ja selecionado (com mudanca propria) nao ganha outra', () => {
    const r = comFilhosDoFrame([mover('f', 30, 0), mover('a', 40, 10)], nos, filhos)
    expect(r.filter((m) => m.type === 'position' && m.id === 'a')).toHaveLength(1)
    expect(posDe(r, 'a')).toEqual({ x: 40, y: 10 })
    expect(posDe(r, 'b')).toEqual({ x: 230, y: 100 })
  })
  it('dois frames com um bloco nos dois: ele anda uma vez so', () => {
    const g = frame('g', 0, 0, [600, 500])
    const dois = new Map([['f', ['b']], ['g', ['b']]])
    const r = comFilhosDoFrame([mover('f', 10, 0), mover('g', 10, 0)], [g, f, b].map(no), dois)
    expect(r.filter((m) => m.type === 'position' && m.id === 'b')).toHaveLength(1)
  })
  it('sem frame arrastado nada muda (mesma lista)', () => {
    const m = [mover('a', 1, 1)]
    expect(comFilhosDoFrame(m, nos, filhos)).toBe(m)
  })
})

describe('ordemDosFrames', () => {
  it('so frames, todos abaixo de -2000, o maior atras do menor', () => {
    const mapa = ordemDosFrames([sticky('s', 0, 0), frame('pequeno', 0, 0, [100, 100]), frame('grande', 0, 0, [900, 900])])
    expect([...mapa.keys()].sort()).toEqual(['grande', 'pequeno'])
    expect(mapa.get('grande')).toBeLessThan(mapa.get('pequeno') ?? -Infinity)
    expect(Math.max(...mapa.values()) + 1000).toBeLessThan(-2000)
  })
})
