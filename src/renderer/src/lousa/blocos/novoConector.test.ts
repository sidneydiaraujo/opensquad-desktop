import { describe, expect, it } from 'vitest'
import type { Bloco, Conector, DocumentoBlocos } from '../../../../shared/blocos'
import { aplicarOps } from '../../../../shared/blocos/ops'
import { conectorPadrao } from '../../../../shared/blocos/conector'
import { caixaDoClone, corDoStickyNovo, ladoDoHandle, opsCloneLigado, opsBlocoNaPonta } from './novoConector'

const caixa = { x: 0, y: 0, largura: 100, altura: 100 }
const sticky = (id: string, z: number): Bloco => ({ id, tipo: 'sticky', texto: 'x', cor: 'rosa', caixa, z, rev: 0, origem: { de: 'usuario' } })
const texto = (id: string): Bloco => ({ id, tipo: 'texto', texto: 'x', tamanho: 'm', caixa, z: 0, rev: 0, origem: { de: 'usuario' } })
const doc = (blocos: Bloco[], conectores: Conector[] = []): DocumentoBlocos => ({ versao: 1, blocos, conectores })
const A = { tipo: 'bloco' as const, id: 'a' }
const T = { tipo: 'quadro' as const, id: 't1' }

describe('corDoStickyNovo', () => {
  it('herda a cor do sticky de origem', () => expect(corDoStickyNovo(doc([sticky('a', 0)]), A)).toBe('rosa'))
  it('de outro bloco ou de quadro e amarelo', () => {
    expect(corDoStickyNovo(doc([texto('a')]), A)).toBe('amarelo')
    expect(corDoStickyNovo(doc([]), T)).toBe('amarelo')
  })
})

describe('opsBlocoNaPonta', () => {
  const solta = { ...conectorPadrao('c9', A, { tipo: 'livre', x: 500, y: 300 })}
  const base = doc([sticky('a', 0), sticky('b', 4)])
  const antes = aplicarOps(base, [{ op: 'ligar', conector: solta }]).doc
  it.each(['sticky', 'forma'] as const)('%s: nasce centrado na ponta, vazio e acima de todos, e a mesma seta o prende', (tipo) => {
    const r = aplicarOps(antes, opsBlocoNaPonta(antes, solta, tipo, 'novo'))
    const b = r.doc.blocos.find((x) => x.id === 'novo')!
    expect(b).toMatchObject({ tipo, texto: '' })
    expect([b.caixa.x + b.caixa.largura / 2, b.caixa.y + b.caixa.altura / 2]).toEqual([500, 300])
    expect(b.z).toBeGreaterThan(Math.max(...base.blocos.map((x) => x.z)))
    expect(r.doc.conectores.find((c) => c.id === 'c9')).toMatchObject({ de: A, para: { tipo: 'bloco', id: 'novo' }, estilo: 'curvo' })
    // um Ctrl+Z devolve a seta solta
    expect(aplicarOps(r.doc, r.inversas).doc).toEqual(antes)
  })
  it('a seta que ja foi presa em algo fica como esta', () => {
    expect(opsBlocoNaPonta(antes, { ...solta, para: { tipo: 'bloco', id: 'x' } }, 'forma', 'novo')).toEqual([])
  })
})

describe('clone pela bolinha', () => {
  const forma: Bloco = { id: 'f', tipo: 'forma', forma: 'losango', texto: 'Decide', cor: 'azul', borda: 'cinza', fonte: 'mono', caixa: { x: 0, y: 0, largura: 120, altura: 80 }, z: 2, rev: 7, origem: { de: 'agente', quadroId: 'q' } } as Bloco
  const ids = { bloco: 'novo', conector: 'c1' }
  it('ladoDoHandle le o id da bolinha', () => {
    expect(ladoDoHandle('conector-cima')).toBe('cima')
    expect(ladoDoHandle('conector-esquerda')).toBe('esquerda')
    expect(ladoDoHandle(null)).toBe('direita')
  })
  it('copia tipo, forma, cor e fonte, nasce vazio, ao lado, acima de todos e do usuario', () => {
    const ops = opsCloneLigado(doc([forma, sticky('s', 9)]), 'f', 'direita', ids)
    const criar = ops[0]
    if (criar?.op !== 'criar') throw new Error('sem criar')
    expect(criar.bloco).toMatchObject({ id: 'novo', tipo: 'forma', forma: 'losango', cor: 'azul', fonte: 'mono', texto: '', z: 10, rev: 0, origem: { de: 'usuario' } })
    expect(ops[1]).toEqual({ op: 'ligar', conector: conectorPadrao('c1', { tipo: 'bloco', id: 'f' }, { tipo: 'bloco', id: 'novo' }) })
  })
  it('cada lado anda o tamanho do bloco mais o vao', () => {
    const d = doc([forma])
    expect(caixaDoClone(d, forma, 'direita')).toMatchObject({ x: 180, y: 0 })
    expect(caixaDoClone(d, forma, 'esquerda')).toMatchObject({ x: -180, y: 0 })
    expect(caixaDoClone(d, forma, 'baixo')).toMatchObject({ x: 0, y: 140 })
    expect(caixaDoClone(d, forma, 'cima')).toMatchObject({ x: 0, y: -140, largura: 120, altura: 80 })
  })
  it('pula o bloco que ja esta no lugar; frame nao atrapalha', () => {
    const ocupado: Bloco = { ...sticky('o', 0), caixa: { x: 180, y: 0, largura: 100, altura: 100 } }
    const moldura: Bloco = { id: 'fr', tipo: 'frame', titulo: 'F', cor: 'cinza', caixa: { x: -1000, y: -1000, largura: 3000, altura: 3000 }, z: 0, rev: 0, origem: { de: 'usuario' } } as Bloco
    expect(caixaDoClone(doc([forma, ocupado, moldura]), forma, 'direita').x).toBe(360)
  })
  it('frame e bloco que nao existe nao clonam', () => {
    const moldura: Bloco = { id: 'fr', tipo: 'frame', titulo: 'F', cor: 'cinza', caixa, z: 0, rev: 0, origem: { de: 'usuario' } } as Bloco
    expect(opsCloneLigado(doc([moldura]), 'fr', 'direita', ids)).toEqual([])
    expect(opsCloneLigado(doc([]), 'x', 'direita', ids)).toEqual([])
  })
  it('o main aceita e um Ctrl+Z desfaz os dois', () => {
    const base = doc([forma])
    const r = aplicarOps(base, opsCloneLigado(base, 'f', 'baixo', ids))
    expect(r.recusadas).toEqual([])
    expect(aplicarOps(r.doc, r.inversas).doc.blocos).toHaveLength(1)
  })
})
