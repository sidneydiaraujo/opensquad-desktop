import { describe, expect, it } from 'vitest'
import type { Bloco, Conector, DocumentoBlocos } from '../../../../shared/blocos'
import { aplicarOps } from '../../../../shared/blocos/ops'
import { copiarBlocos, opsApagar, opsCriar, opsOrdem, planoApagar } from './colar'

const sticky = (id: string, z: number, x = 0): Bloco => ({
  id, tipo: 'sticky', caixa: { x, y: 10, largura: 100, altura: 80 }, z, rev: 7,
  origem: { de: 'agente', quadroId: 'q1', lote: 'l1' }, texto: id, cor: 'amarelo',
})
const liga = (id: string, de: string, para: string): Conector => ({
  id, de: { tipo: 'bloco', id: de }, para: { tipo: 'bloco', id: para }, cor: 'cinza',
  estilo: 'reto', traco: 'cheio', setas: 'fim', origem: { de: 'usuario' },
})
let n = 0
const seq = (): string => `n${++n}`

describe('copiarBlocos', () => {
  it('ids novos, rev 0, origem usuario, em cima de tudo', () => {
    const r = copiarBlocos([sticky('a', 3), sticky('b', 1)], [], { vez: 1, zAcima: 10 }, seq)
    expect(r.blocos.map((b) => b.id).some((id) => id === 'a' || id === 'b')).toBe(false)
    expect(new Set(r.blocos.map((b) => b.id)).size).toBe(2)
    expect(r.blocos.every((b) => b.rev === 0 && b.origem.de === 'usuario')).toBe(true)
    // b estava abaixo de a: continua abaixo
    expect(r.blocos.map((b) => [(b as { texto: string }).texto, b.z])).toEqual([['b', 10], ['a', 11]])
  })

  it('colar duas vezes desloca 24 e depois 48', () => {
    const a = sticky('a', 0, 100)
    expect(copiarBlocos([a], [], { vez: 1, zAcima: 1 }, seq).blocos[0]?.caixa).toMatchObject({ x: 124, y: 34 })
    expect(copiarBlocos([a], [], { vez: 2, zAcima: 1 }, seq).blocos[0]?.caixa).toMatchObject({ x: 148, y: 58 })
  })

  it('conector entre copiados vira conector entre as copias; com ponta fora nao e copiado', () => {
    const r = copiarBlocos([sticky('a', 0), sticky('b', 1)], [liga('c1', 'a', 'b'), liga('c2', 'a', 'x')], { vez: 1, zAcima: 5 }, seq)
    expect(r.conectores).toHaveLength(1)
    const ids = r.blocos.map((b) => b.id)
    const c = r.conectores[0]!
    expect([c.de, c.para].every((p) => p.tipo === 'bloco' && ids.includes(p.id))).toBe(true)
    expect(r.conectores[0]?.id).not.toBe('c1')
  })

  it('as ops de criar valem no aplicarOps', () => {
    const doc: DocumentoBlocos = { versao: 1, blocos: [sticky('a', 0), sticky('b', 1)], conectores: [liga('c1', 'a', 'b')] }
    const r = aplicarOps(doc, opsCriar(copiarBlocos(doc.blocos, doc.conectores, { vez: 1, zAcima: 2 }, seq)))
    expect(r.recusadas).toEqual([])
    expect(r.doc.blocos).toHaveLength(4)
    expect(r.doc.conectores).toHaveLength(2)
  })
})

describe('opsOrdem', () => {
  const doc: DocumentoBlocos = {
    versao: 1, conectores: [],
    blocos: [sticky('a', 0), sticky('b', 1), sticky('c', 2), sticky('d', 3), sticky('e', 4)],
  }
  const zs = (d: DocumentoBlocos) => Object.fromEntries(d.blocos.map((b) => [b.id, b.z]))

  it('frente: 3 blocos acima do maior, na mesma ordem entre eles', () => {
    const op = opsOrdem(doc, ['d', 'a', 'b'], 'frente')!
    const z = zs(aplicarOps(doc, [op]).doc)
    expect(z.a).toBeGreaterThan(z.e!)
    expect(z.a! < z.b! && z.b! < z.d!).toBe(true)
  })

  it('tras: abaixo do menor, na mesma ordem entre eles', () => {
    const op = opsOrdem(doc, ['e', 'c', 'd'], 'tras')!
    const z = zs(aplicarOps(doc, [op]).doc)
    expect(z.e).toBeLessThan(z.a!)
    expect(z.c! < z.d! && z.d! < z.e!).toBe(true)
  })

  it('nada selecionado, ou todos, nao gera op', () => {
    expect(opsOrdem(doc, [], 'frente')).toBeNull()
    expect(opsOrdem(doc, ['a', 'b', 'c', 'd', 'e'], 'tras')).toBeNull()
  })
})

describe('planoApagar', () => {
  it('so blocos: apaga e avisa quantos', () => {
    expect(planoApagar([{ id: 'a', type: 'bloco' }, { id: 'b', type: 'bloco' }, { id: 'c', type: 'bloco' }]))
      .toEqual({ ids: ['a', 'b', 'c'], conectores: [], aviso: '3 blocos apagados · Ctrl+Z desfaz' })
    expect(planoApagar([{ id: 'a', type: 'bloco' }])?.aviso).toBe('1 bloco apagado · Ctrl+Z desfaz')
  })
  it('com terminal: apaga so os blocos e avisa; so terminais: nada', () => {
    const r = planoApagar([{ id: 'q1', type: 'quadro' }, { id: 'a', type: 'bloco' }, { id: 'n1', type: 'nota' }])
    expect(r?.ids).toEqual(['a'])
    expect(r?.aviso).toContain('Terminais não são fechados pelo Delete')
    expect(planoApagar([{ id: 'q1', type: 'quadro' }, { id: 'q2', type: 'quadro' }])).toBeNull()
  })
  it('1 linha apagada', () => {
    expect(planoApagar([], [{ id: 'c1', type: 'conector' }])).toEqual({ ids: [], conectores: ['c1'], aviso: '1 linha apagada · Ctrl+Z desfaz' })
    expect(planoApagar([], [{ id: 'c1', type: 'conector' }, { id: 'c2', type: 'conector' }])?.aviso).toBe('2 linhas apagadas · Ctrl+Z desfaz')
  })
  it('2 blocos e 1 linha apagados', () => {
    const r = planoApagar([{ id: 'a', type: 'bloco' }, { id: 'b', type: 'bloco' }], [{ id: 'c1', type: 'conector' }])
    expect(r).toEqual({ ids: ['a', 'b'], conectores: ['c1'], aviso: '2 blocos e 1 linha apagados · Ctrl+Z desfaz' })
  })
  it('linha do time selecionada nao e apagada pelo Delete', () => {
    expect(planoApagar([], [{ id: 'l1', type: 'time' }])).toBeNull()
    expect(planoApagar([{ id: 'a', type: 'bloco' }], [{ id: 'l1', type: 'time' }])?.conectores).toEqual([])
  })
})

describe('opsApagar', () => {
  const doc: DocumentoBlocos = { versao: 1, blocos: [sticky('a', 0), sticky('b', 1), sticky('c', 2)], conectores: [liga('k1', 'a', 'b'), liga('k2', 'b', 'c')] }
  it('linha selecionada junto com o bloco dela: nada recusado, e um Ctrl+Z devolve tudo', () => {
    const ops = opsApagar({ ids: ['a'], conectores: ['k1', 'k2'] })
    expect(ops.map((o) => o.op)).toEqual(['desligar', 'remover'])
    const r = aplicarOps(doc, ops)
    expect(r.recusadas).toEqual([])
    expect(r.doc.conectores).toEqual([])
    expect(r.doc.blocos.map((b) => b.id)).toEqual(['b', 'c'])
    expect(aplicarOps(r.doc, r.inversas).doc.conectores.map((c) => c.id).sort()).toEqual(['k1', 'k2'])
  })
  it('so linha: um desligar; so bloco: um remover', () => {
    expect(opsApagar({ ids: [], conectores: ['k1'] })).toEqual([{ op: 'desligar', ids: ['k1'] }])
    expect(opsApagar({ ids: ['a'], conectores: [] })).toEqual([{ op: 'remover', ids: ['a'] }])
  })
})
