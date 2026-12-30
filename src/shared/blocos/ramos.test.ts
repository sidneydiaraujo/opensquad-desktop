import { describe, expect, it } from 'vitest'
import type { Bloco, Conector } from '../blocos'
import { conectorPadrao } from './conector'
import { comRamos, esquemaDe, guardadosPor, ocultos, paiDe, proximoPasso, ramosInteiros } from './ramos'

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
  it('esconde tudo que vem depois, mesmo o que outro bloco tambem alcanca (D118)', () => {
    const d = doc('a', 'abcdx', [liga('a', 'b'), liga('a', 'c'), liga('x', 'c'), liga('c', 'd')])
    expect([...ocultos(d)].sort()).toEqual(['b', 'c', 'd'])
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

// O fluxo do Sidney (29/12): a linha principal vai para a direita e o "erro" volta ao comeco por uma seta.
describe('esconder aos poucos (Fatia 55)', () => {
  const ORDEM = ['cerimonia', 'jira', 'backlog', 'construcao', 'homologacao', 'erro', 'requisito', 'retro'] as const
  const LUGAR: Record<string, [number, number]> = {
    cerimonia: [0, 0], jira: [200, 0], backlog: [400, 0], construcao: [600, 0], homologacao: [800, 0], erro: [800, 200], requisito: [0, 200], retro: [200, 200],
  }
  const SETAS = [
    liga('cerimonia', 'jira'), liga('jira', 'backlog'), liga('backlog', 'construcao'), liga('construcao', 'homologacao'),
    liga('homologacao', 'erro'), liga('erro', 'cerimonia'), liga('cerimonia', 'requisito'), liga('jira', 'retro'),
  ]
  const fluxo = (campos: Partial<Extract<Bloco, { tipo: 'sticky' }>> = {}, setas = SETAS) => ({
    blocos: ORDEM.map((id): Bloco => ({ ...(sticky(id) as Extract<Bloco, { tipo: 'sticky' }>), caixa: { x: LUGAR[id]![0], y: LUGAR[id]![1], largura: 120, altura: 60 }, ...(id === 'backlog' ? campos : {}) })),
    conectores: setas,
  })
  const frente = { recolhido: true, soFrente: true }

  it('um clique: some o que esta a frente; quem esta antes fica, mesmo com a seta que volta', () => {
    expect([...ocultos(fluxo(frente))].sort()).toEqual(['construcao', 'erro', 'homologacao'])
  })
  it('dois cliques: some tudo que as setas alcancam', () => {
    expect(ocultos(fluxo({ recolhido: true })).size).toBe(ORDEM.length - 1)
  })
  it('cada passo solta um bloco, na ordem das setas, e o ultimo abre o ramo', () => {
    const vistos: string[][] = []
    let soltos: number | null = 0
    for (let i = 0; i < 10 && soltos !== null; i++) {
      const d = fluxo({ ...frente, soltos })
      vistos.push([...ocultos(d)])
      soltos = proximoPasso(d, 'backlog')
    }
    expect(vistos).toEqual([['construcao', 'homologacao', 'erro'], ['homologacao', 'erro'], ['erro']])
  })
  it('de dois ramos, sai primeiro o da seta criada antes', () => {
    const setas = [liga('backlog', 'homologacao'), liga('backlog', 'construcao')]
    expect([...ocultos(fluxo({ ...frente, soltos: 1 }, setas))]).toEqual(['construcao'])
  })
  it('circulo em pe: o que esta antes e o de cima', () => {
    const d = fluxo(frente, [liga('jira', 'backlog'), liga('backlog', 'construcao'), liga('construcao', 'jira')])
    const y: Record<string, number> = { jira: 0, backlog: 200, construcao: 400 }
    d.blocos = d.blocos.map((b) => ({ ...b, caixa: { ...b.caixa, x: 0, y: y[b.id] ?? 900 } }))
    expect([...ocultos(d)]).toEqual(['construcao'])
  })
  it('um frame some e volta com o que esta dentro; o frame em que o bloco mora fica', () => {
    const quadro = (id: string, x: number): Bloco => ({ id, tipo: 'frame', titulo: '', cor: 'cinza', caixa: { x, y: -10, largura: 150, altura: 100 }, z: 0, rev: 0, origem: { de: 'usuario' } })
    const base = fluxo(frente, [liga('backlog', 'f'), liga('backlog', 'casa')])
    const d = { ...base, blocos: [...base.blocos, quadro('f', 590), quadro('casa', 390)] }
    expect([...ocultos(d)].sort()).toEqual(['construcao', 'f'])
    expect(proximoPasso(d, 'backlog')).toBeNull()
  })
  it('um passo que outro ramo ainda esconde nao gasta o clique', () => {
    const d = fluxo(frente)
    d.blocos = d.blocos.map((b) => (b.id === 'construcao' ? { ...b, recolhido: true, soFrente: true } : b) as Bloco)
    const solto = fluxo({ ...frente, soltos: proximoPasso(d, 'backlog')! })
    solto.blocos = solto.blocos.map((b) => (b.id === 'construcao' ? { ...b, recolhido: true, soFrente: true } : b) as Bloco)
    expect([...ocultos(solto)]).toEqual(['homologacao', 'erro'])
    expect(proximoPasso(solto, 'backlog')).toBeNull()
  })
  it('com parte a vista, mover o bloco nao leva o resto', () => {
    expect(ramosInteiros(fluxo(frente)).size).toBe(1)
    expect(ramosInteiros(fluxo({ ...frente, soltos: 1 })).size).toBe(0)
  })
})
