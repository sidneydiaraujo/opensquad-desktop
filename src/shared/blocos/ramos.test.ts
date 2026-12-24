import { describe, expect, it } from 'vitest'
import type { Bloco, Conector } from '../blocos'
import { conectorPadrao } from './conector'
import { comRamos, esquemaDe, guardadosPor, ocultos, paiDe } from './ramos'

const sticky = (id: string, recolhido = false): Bloco => ({
  id, tipo: 'sticky', texto: id, cor: 'azul', caixa: { x: 0, y: 0, largura: 100, altura: 100 }, z: 0, rev: 0, origem: { de: 'usuario' }, ...(recolhido ? { recolhido } : {}),
})
const liga = (de: string, para: string, extra: Partial<Conector> = {}): Conector => ({ ...conectorPadrao(`${de}${para}`, { tipo: 'bloco', id: de }, { tipo: 'bloco', id: para }), ...extra })
const doc = (fechados: string, ids: string, setas: Conector[]) => ({ blocos: [...ids].map((i) => sticky(i, fechados.includes(i))), conectores: setas })

describe('ramos', () => {
  it('guarda tudo que vem depois; sem nada recolhido, nada some', () => {
    const setas = [liga('a', 'b'), liga('b', 'c'), liga('x', 'a')]
    expect(ocultos(doc('', 'abcx', setas)).size).toBe(0)
    expect([...ocultos(doc('a', 'abcx', setas))].sort()).toEqual(['b', 'c'])
  })
  it('quem tambem e alcancado por fora continua a vista, com o que vem depois dele', () => {
    const d = doc('a', 'abcdx', [liga('a', 'b'), liga('a', 'c'), liga('x', 'c'), liga('c', 'd')])
    expect([...ocultos(d)]).toEqual(['b'])
  })
  it('circulo: o bloco recolhido nunca some', () => {
    expect([...ocultos(doc('a', 'abc', [liga('a', 'b'), liga('b', 'c'), liga('c', 'a')]))].sort()).toEqual(['b', 'c'])
    const dois = ocultos(doc('ab', 'ab', [liga('a', 'b'), liga('b', 'a')]))
    expect(dois.size).toBe(1)
  })
  it('recolhido dentro de recolhido: o de fora guarda os dois', () => {
    const g = guardadosPor(doc('ab', 'abc', [liga('a', 'b'), liga('b', 'c')]))
    expect([...ocultos(doc('ab', 'abc', [liga('a', 'b'), liga('b', 'c')]))].sort()).toEqual(['b', 'c'])
    expect(g.get('a')).toEqual(expect.arrayContaining(['b']))
  })
  it('a seta so no comeco le ao contrario; bola e losango nao dao sentido', () => {
    expect(paiDe(doc('', 'ab', [liga('a', 'b', { setas: 'inicio' })]), 'a')).toBe('b')
    expect(paiDe(doc('', 'ab', [liga('a', 'b', { setas: 'ambas', pontaDe: 'bola' })]), 'b')).toBe('a')
  })
  it('mover o recolhido leva o ramo; o esquema junta por qualquer sentido', () => {
    const d = doc('a', 'abc', [liga('a', 'b')])
    const caixas = comRamos(d, [{ id: 'a', caixa: { x: 50, y: 10, largura: 100, altura: 100 } }])
    expect(caixas.find((c) => c.id === 'b')?.caixa).toMatchObject({ x: 50, y: 10 })
    expect(caixas).toHaveLength(2)
    expect(esquemaDe(d, 'b').sort()).toEqual(['a', 'b'])
  })
})
