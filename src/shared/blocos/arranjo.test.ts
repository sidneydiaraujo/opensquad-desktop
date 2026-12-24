import { describe, expect, it } from 'vitest'
import type { Bloco, Caixa, Conector, DocumentoBlocos } from '../blocos'
import { alvoDoArranjo, arranjar, opsDoArranjo, opsSoltarSetas } from './arranjo'
import { conectorPadrao } from './conector'
import { contem } from './geometria'
import { aplicarOps } from './ops'

const caixa = (x: number, y: number, largura = 100, altura = 60): Caixa => ({ x, y, largura, altura })
const base = { z: 0, rev: 0, origem: { de: 'usuario' as const } }
const sticky = (id: string, c: Caixa, extra: object = {}): Bloco => ({ ...base, id, tipo: 'sticky', texto: id, cor: 'azul', caixa: c, ...extra })
const frame = (id: string, c: Caixa): Bloco => ({ ...base, id, tipo: 'frame', titulo: id, cor: 'cinza', caixa: c })
const liga = (de: string, para: string, extra: Partial<Conector> = {}): Conector => ({ ...conectorPadrao(`${de}${para}`, { tipo: 'bloco', id: de }, { tipo: 'bloco', id: para }), ...extra })
const doc = (blocos: Bloco[], conectores: Conector[] = []): DocumentoBlocos => ({ versao: 1, blocos, conectores })
const cruzam = (a: Caixa, b: Caixa): boolean => a.x < b.x + b.largura && b.x < a.x + a.largura && a.y < b.y + b.altura && b.y < a.y + a.altura
const depois = (d: DocumentoBlocos, ids: string[], extra: object = {}) => {
  const a = arranjar(d, { ids, direcao: 'direita', ...extra })!
  const r = aplicarOps(d, opsDoArranjo(a))
  return { a, r, c: (id: string) => r.doc.blocos.find((b) => b.id === id)!.caixa }
}
const tres = [sticky('a', caixa(0, 0)), sticky('b', caixa(10, 10)), sticky('c', caixa(20, 20))]
const setas = [liga('a', 'b'), liga('a', 'c')]

describe('alvoDoArranjo', () => {
  it('um bloco pega o esquema dele; travado e ramo guardado ficam fora; frame pega so o que tem seta', () => {
    const d = doc([...tres, sticky('solto', caixa(500, 500)), sticky('preso', caixa(0, 300), { travado: true }), frame('f', caixa(-50, -50, 900, 900))], [...setas, liga('a', 'preso')])
    expect(alvoDoArranjo(d, ['b'])).toEqual(['a', 'b', 'c'])
    expect(alvoDoArranjo(d, ['f'])).toEqual(['a', 'b', 'c'])
    expect(alvoDoArranjo(d, [])).toEqual(['a', 'b', 'c'])
    expect(alvoDoArranjo(d, ['a', 'solto'])).toEqual(['a', 'solto'])
    expect(alvoDoArranjo(doc([sticky('a', caixa(0, 0), { recolhido: true }), tres[1]!], [liga('a', 'b')]), ['a'])).toEqual(['a'])
  })
})

describe('arranjar', () => {
  it('ninguem se cobre, e um desfazer devolve lugares, lados e dobras', () => {
    const d = doc(tres, setas)
    const { r, c } = depois(d, ['a', 'b', 'c'])
    expect(cruzam(c('a'), c('b')) || cruzam(c('b'), c('c')) || cruzam(c('a'), c('c'))).toBe(false)
    expect(r.doc.conectores[0]).toMatchObject({ de: { lado: 'direita' }, para: { lado: 'esquerda' }, auto: true })
    expect(aplicarOps(r.doc, r.inversas).doc).toEqual(d)
  })
  it('nao cobre bloco de fora do esquema nem terminal: vai para um lugar livre', () => {
    const estorvo = sticky('x', caixa(180, -40, 100, 300))
    const terminal = caixa(-400, 300, 2000, 600)
    const { a, c } = depois(doc([...tres, estorvo], setas), ['a', 'b', 'c'], { quadros: [terminal] })
    expect(a.desviou).toBe(true)
    for (const id of ['a', 'b', 'c']) for (const o of [estorvo.caixa, terminal]) expect(cruzam(c(id), o)).toBe(false)
  })
  it('o bloco fixo nao sai do lugar', () => {
    expect(depois(doc(tres, setas), ['a', 'b', 'c'], { fixo: 'a' }).c('a')).toEqual(caixa(0, 0))
  })
  it('no frame: ninguem sai dele, ele cresce, e se cobrir vizinho vai inteiro para outro lugar', () => {
    const f = frame('f', caixa(-30, -30, 200, 150))
    const vizinho = sticky('v', caixa(200, 0))
    const { a, c } = depois(doc([f, ...tres, vizinho], setas), ['a', 'b', 'c'])
    for (const id of ['a', 'b', 'c']) expect(contem(c('f'), c(id))).toBe(true)
    expect(cruzam(c('f'), c('v'))).toBe(false)
    expect(a.desviou).toBe(true)
  })
  it('esquema em dois frames: cada bloco continua no seu', () => {
    const d = doc([frame('f', caixa(-30, -30, 400, 300)), frame('g', caixa(1000, 0, 400, 300)), ...tres, sticky('d', caixa(1040, 40)), sticky('e', caixa(1050, 50))], [...setas, liga('b', 'd'), liga('d', 'e')])
    const { c } = depois(d, ['a', 'b', 'c', 'd', 'e'])
    expect(['a', 'b', 'c'].every((i) => contem(c('f'), c(i)))).toBe(true)
    expect(['d', 'e'].every((i) => contem(c('g'), c(i)))).toBe(true)
  })
  it('um bloco so nao tem o que arrumar', () => {
    expect(arranjar(doc(tres), { ids: ['a'], direcao: 'baixo' })).toBeNull()
  })
  it('mexer num bloco solta so as setas presas pelo Organizar', () => {
    const { r } = depois(doc(tres, setas), ['a', 'b', 'c'])
    const solto = aplicarOps(r.doc, opsSoltarSetas(r.doc, ['b'])).doc
    expect(solto.conectores[0]).toEqual(setas[0])
    expect(solto.conectores[1]!.auto).toBe(true)
    expect(opsSoltarSetas(doc(tres, setas), ['b'])).toEqual([])
    // o esquema inteiro arrastado junto continua como esta
    expect(opsSoltarSetas(r.doc, ['a', 'b', 'c'])).toEqual([])
  })
})
