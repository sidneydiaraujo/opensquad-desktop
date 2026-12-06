import type { EdgeChange } from '@xyflow/react'
import { describe, expect, it } from 'vitest'
import type { Conector, DocumentoBlocos } from '../../../../shared/blocos'
import { aplicarOps } from '../../../../shared/blocos/ops'
import { ajusteDoMenu, rotuloLimpo, selecaoDasArestas } from './opcoesConector'
import { conectorPadrao } from '../../../../shared/blocos/conector'

const c = conectorPadrao('c1', { tipo: 'bloco', id: 'a' }, { tipo: 'bloco', id: 'b' })
const comRotulo: Conector = { ...c, rotulo: 'usa' }

describe('ajusteDoMenu', () => {
  it('cada item vira uma op ajustarConector so com o campo que muda', () => {
    expect(ajusteDoMenu(c, { estilo: 'reto' })).toEqual({ op: 'ajustarConector', id: 'c1', campos: { estilo: 'reto' } })
    expect(ajusteDoMenu(c, { setas: 'ambas' })).toEqual({ op: 'ajustarConector', id: 'c1', campos: { setas: 'ambas' } })
    expect(ajusteDoMenu(c, { traco: 'tracejado' })).toEqual({ op: 'ajustarConector', id: 'c1', campos: { traco: 'tracejado' } })
    expect(ajusteDoMenu(c, { cor: 'azul' })).toEqual({ op: 'ajustarConector', id: 'c1', campos: { cor: 'azul' } })
  })
  it('o item ja marcado nao manda nada (nao gasta um passo do Ctrl+Z)', () => {
    expect(ajusteDoMenu(c, { estilo: 'curvo' })).toBeNull()
    expect(ajusteDoMenu(c, { cor: 'cinza', setas: 'fim' })).toBeNull()
    expect(ajusteDoMenu(c, { rotulo: '   ' })).toBeNull()
    expect(ajusteDoMenu(comRotulo, { rotulo: ' usa ' })).toBeNull()
  })
  it('rotulo e guardado sem espaco nas pontas; vazio apaga', () => {
    expect(ajusteDoMenu(c, { rotulo: '  chama  ' })).toEqual({ op: 'ajustarConector', id: 'c1', campos: { rotulo: 'chama' } })
    expect(ajusteDoMenu(comRotulo, { rotulo: '' })).toEqual({ op: 'ajustarConector', id: 'c1', campos: { rotulo: '' } })
  })
  it('rotulo maior que o limite e cortado (o main recusaria)', () => {
    expect(rotuloLimpo('x'.repeat(250))).toHaveLength(200)
  })
  it('o main aplica a op e a inversa devolve a linha como era', () => {
    const doc: DocumentoBlocos = { versao: 1, blocos: [], conectores: [comRotulo] }
    const op = ajusteDoMenu(comRotulo, { rotulo: '' })
    if (!op) throw new Error('sem op')
    const ida = aplicarOps(doc, [op])
    expect(ida.doc.conectores[0]).not.toHaveProperty('rotulo')
    expect(aplicarOps(ida.doc, ida.inversas).doc.conectores[0]).toEqual(comRotulo)
  })
})

describe('selecaoDasArestas', () => {
  const ehConector = (id: string): boolean => id.startsWith('c')
  const sel = (id: string, selected: boolean): EdgeChange => ({ type: 'select', id, selected })
  it('clique na linha do conector seleciona; clique fora tira', () => {
    const um = selecaoDasArestas(new Set(), [sel('c1', true)], ehConector)
    expect([...um]).toEqual(['c1'])
    expect([...selecaoDasArestas(um, [sel('c1', false)], ehConector)]).toEqual([])
  })
  it('a linha do time nunca fica selecionada', () => {
    expect([...selecaoDasArestas(new Set(), [sel('l1', true)], ehConector)]).toEqual([])
  })
  it('nada mudou: o mesmo Set (a tela nao remonta as arestas)', () => {
    const atual = new Set(['c1'])
    expect(selecaoDasArestas(atual, [sel('c1', true), sel('l1', true)], ehConector)).toBe(atual)
  })
  it('linha que saiu deixa a selecao', () => {
    expect([...selecaoDasArestas(new Set(['c1']), [{ type: 'remove', id: 'c1' }], ehConector)]).toEqual([])
  })
})
