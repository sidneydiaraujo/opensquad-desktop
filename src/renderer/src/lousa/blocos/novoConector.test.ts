import { describe, expect, it } from 'vitest'
import type { Bloco, Conector, DocumentoBlocos } from '../../../../shared/blocos'
import { aplicarOps } from '../../../../shared/blocos/ops'
import { conectorPadrao, corDoStickyNovo, jaLigados, opsStickyLigado } from './novoConector'

const caixa = { x: 0, y: 0, largura: 100, altura: 100 }
const sticky = (id: string, z: number): Bloco => ({ id, tipo: 'sticky', texto: 'x', cor: 'rosa', caixa, z, rev: 0, origem: { de: 'usuario' } })
const texto = (id: string): Bloco => ({ id, tipo: 'texto', texto: 'x', tamanho: 'm', caixa, z: 0, rev: 0, origem: { de: 'usuario' } })
const doc = (blocos: Bloco[], conectores: Conector[] = []): DocumentoBlocos => ({ versao: 1, blocos, conectores })
const A = { tipo: 'bloco' as const, id: 'a' }
const B = { tipo: 'bloco' as const, id: 'b' }
const T = { tipo: 'quadro' as const, id: 't1' }

describe('conectorPadrao', () => {
  it('bloco para bloco: curvo, cheio, seta no fim, cinza', () => {
    expect(conectorPadrao('c1', A, B)).toEqual({
      id: 'c1', de: A, para: B, cor: 'cinza', estilo: 'curvo', traco: 'cheio', setas: 'fim', origem: { de: 'usuario' },
    })
  })
  it('com uma ponta quadro (qualquer lado) e tracejado', () => {
    expect(conectorPadrao('c1', A, T).traco).toBe('tracejado')
    expect(conectorPadrao('c1', T, A).traco).toBe('tracejado')
  })
  it('nao leva o lado da ponta (a ponta e flutuante)', () => {
    expect(conectorPadrao('c1', { ...A, lado: 'cima' }, B).de).toEqual(A)
  })
})

describe('jaLigados', () => {
  const c = conectorPadrao('c1', A, B)
  it('mesmas pontas na mesma direcao: ligados', () => expect(jaLigados([c], A, B)).toBe(true))
  it('direcao contraria nao conta como repetida', () => expect(jaLigados([c], B, A)).toBe(false))
  it('mesmo id com tipo diferente nao confunde', () => expect(jaLigados([c], A, { tipo: 'quadro', id: 'b' })).toBe(false))
})

describe('corDoStickyNovo', () => {
  it('herda a cor do sticky de origem', () => expect(corDoStickyNovo(doc([sticky('a', 0)]), A)).toBe('rosa'))
  it('de outro bloco ou de quadro e amarelo', () => {
    expect(corDoStickyNovo(doc([texto('a')]), A)).toBe('amarelo')
    expect(corDoStickyNovo(doc([]), T)).toBe('amarelo')
  })
})

describe('opsStickyLigado', () => {
  const base = doc([sticky('a', 0), sticky('b', 4)])
  const ops = opsStickyLigado(base, A, { x: 500, y: 300 }, { bloco: 'novo', conector: 'c9' })
  it('cria o sticky 200x200 centrado no ponto, acima de todos, vazio (ja abre escrevendo)', () => {
    const criar = ops[0]
    expect(criar?.op).toBe('criar')
    if (criar?.op !== 'criar') return
    expect(criar.bloco).toMatchObject({ id: 'novo', tipo: 'sticky', texto: '', cor: 'rosa', z: 5 })
    expect(criar.bloco.caixa).toEqual({ x: 400, y: 200, largura: 200, altura: 200 })
  })
  it('liga a origem ao sticky novo', () => {
    expect(ops[1]).toEqual({ op: 'ligar', conector: conectorPadrao('c9', A, { tipo: 'bloco', id: 'novo' }) })
  })
  it('o main aceita os dois de uma vez e uma inversa so desfaz os dois', () => {
    const r = aplicarOps(base, ops)
    expect(r.recusadas).toEqual([])
    expect(r.doc.blocos).toHaveLength(3)
    expect(r.doc.conectores).toHaveLength(1)
    const volta = aplicarOps(r.doc, r.inversas)
    expect(volta.doc.blocos).toHaveLength(2)
    expect(volta.doc.conectores).toHaveLength(0)
  })
})
