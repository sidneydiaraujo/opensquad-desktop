import { describe, expect, it } from 'vitest'
import type { Bloco, Caixa, DocumentoBlocos } from '../../../../shared/blocos'
import { lerLista } from '../../../../shared/blocos/lista'
import { aplicarOps, type Op } from '../../../../shared/blocos/ops'
import { documento, forma, frame, seta } from './deTeste'
import { opsDaLista, type ComoColar } from './listaColada'
import { cobre } from './lugares'
import { opsInserirNaSeta } from './naSeta'
import { opsFilho, opsIrmao, vizinho, type Mesa } from './teclado'

const IDS = { bloco: 'novo', conector: 'nova' }
const mesa = (doc: DocumentoBlocos, extra: Partial<Mesa> = {}): Mesa => ({ doc, quadros: [], direcao: 'direita', manter: false, ...extra })
const depois = (doc: DocumentoBlocos, ops: Op[]): DocumentoBlocos => {
  const r = aplicarOps(doc, ops)
  expect(r.recusadas).toEqual([])
  return r.doc
}
const caixa = (doc: DocumentoBlocos, id: string): Caixa => doc.blocos.find((b) => b.id === id)!.caixa
const semSobrepor = (doc: DocumentoBlocos): void => {
  const bs = doc.blocos.filter((b) => b.tipo !== 'frame')
  bs.forEach((a, i) => bs.slice(i + 1).forEach((b) => expect(cobre(a.caixa, b.caixa), `${a.id} e ${b.id}`).toBe(false)))
}

describe('Tab e Enter', () => {
  it('Tab nasce a direita, ligado, vazio e com o visual do pai, sem a etiqueta nem o grupo dele', () => {
    const doc = documento([forma('a', 0, 0, { cor: 'rosa', etiquetas: ['feito'], grupo: 'g', negrito: true })])
    const d = depois(doc, opsFilho(mesa(doc), 'a', IDS))
    const novo = d.blocos.find((b) => b.id === 'novo') as Extract<Bloco, { tipo: 'forma' }>
    expect(novo).toMatchObject({ tipo: 'forma', cor: 'rosa', negrito: true, texto: '', caixa: { x: 260, y: 0 } })
    expect(novo.etiquetas ?? novo.grupo).toBeUndefined()
    expect(d.conectores).toMatchObject([{ de: { id: 'a' }, para: { id: 'novo' } }])
  })
  it('o segundo filho fica embaixo do primeiro; no fluxo para baixo, ao lado', () => {
    const doc = documento([forma('a', 0, 0), forma('b', 260, 0)], [seta('s', 'a', 'b')])
    expect(caixa(depois(doc, opsFilho(mesa(doc), 'a', IDS)), 'novo')).toMatchObject({ x: 260, y: 108 })
    const desce = documento([forma('a', 0, 0), forma('b', 0, 160)], [seta('s', 'a', 'b')])
    expect(caixa(depois(desce, opsFilho(mesa(desce, { direcao: 'baixo' }), 'a', IDS)), 'novo')).toMatchObject({ x: 208, y: 160 })
  })
  it('nunca nasce atras de um terminal nem em cima de outro bloco', () => {
    const doc = documento([forma('a', 0, 0), forma('x', 260, 10)])
    const quadro = { x: 240, y: 90, largura: 300, altura: 200 }
    const c = caixa(depois(doc, opsFilho(mesa(doc, { quadros: [quadro] }), 'a', IDS)), 'novo')
    expect(cobre(c, quadro) || cobre(c, caixa(doc, 'x'))).toBe(false)
  })
  it('dentro de um frame, o frame cresce para o filho nao nascer do lado de fora', () => {
    const doc = documento([frame('f', -20, -20, 260, 160), forma('a', 0, 0)])
    const d = depois(doc, opsFilho(mesa(doc), 'a', IDS))
    expect(caixa(d, 'f').largura).toBeGreaterThan(460)
  })
  it('num ramo recolhido, Tab abre o ramo antes', () => {
    const doc = documento([forma('a', 0, 0, { recolhido: true }), forma('b', 260, 0)], [seta('s', 'a', 'b')])
    expect((depois(doc, opsFilho(mesa(doc), 'a', IDS)).blocos[0] as { recolhido?: boolean }).recolhido).toBeFalsy()
  })
  it('Enter cria um irmao ligado ao mesmo pai; sem pai nao faz nada', () => {
    const doc = documento([forma('a', 0, 0), forma('b', 260, 0)], [seta('s', 'a', 'b')])
    const d = depois(doc, opsIrmao(mesa(doc), 'b', IDS))
    expect(caixa(d, 'novo')).toMatchObject({ x: 260, y: 108 })
    expect(d.conectores[1]).toMatchObject({ de: { id: 'a' }, para: { id: 'novo' } })
    expect(opsIrmao(mesa(doc), 'a', IDS)).toEqual([])
  })
  it('com "Manter organizado", o esquema se arruma e a raiz nao sai do lugar', () => {
    const doc = documento([forma('a', 50, 300), forma('b', 900, 0), forma('c', 700, 900)], [seta('s', 'a', 'b'), seta('t', 'a', 'c')])
    const d = depois(doc, opsFilho(mesa(doc, { manter: true }), 'a', IDS))
    expect(caixa(d, 'a')).toMatchObject({ x: 50, y: 300 })
    expect(new Set(['b', 'c', 'novo'].map((i) => caixa(d, i).x)).size).toBe(1)
    semSobrepor(d)
  })
  it('Ctrl+seta vai ao mais perto naquele rumo e pula o que esta guardado', () => {
    const doc = documento([forma('a', 0, 0), forma('b', 260, 0), forma('c', 260, 300), forma('d', 0, 200)], [seta('s', 'a', 'b')])
    expect([vizinho(doc, 'a', 'ArrowRight'), vizinho(doc, 'a', 'ArrowDown'), vizinho(doc, 'a', 'ArrowLeft')]).toEqual(['b', 'd', null])
    const fechado = documento([forma('a', 0, 0, { recolhido: true }), ...doc.blocos.slice(1)], doc.conectores)
    expect(vizinho(fechado, 'a', 'ArrowRight')).toBe('c')
  })
})

describe('bloco no meio da seta', () => {
  const doc = documento([forma('a', 0, 0), forma('b', 260, 0), forma('c', 520, 0)], [seta('s', 'a', 'b', { rotulo: 'sim', cor: 'verde' }), seta('t', 'b', 'c')])
  it('entra na linha, empurra o que vem depois e fica a -> novo -> b', () => {
    const d = depois(doc, opsInserirNaSeta(mesa(doc), 's', IDS))
    semSobrepor(d)
    expect(caixa(d, 'a')).toEqual(caixa(doc, 'a'))
    expect(caixa(d, 'c').x - caixa(d, 'b').x).toBe(260)
    expect(caixa(d, 'novo').y).toBe(0)
    const s = d.conectores.find((c) => c.id === 's')!
    const n = d.conectores.find((c) => c.id === 'nova')!
    expect([s.de, s.para, n.de, n.para].map((p) => (p as { id: string }).id)).toEqual(['a', 'novo', 'novo', 'b'])
    expect([s.rotulo, n.rotulo, n.cor]).toEqual(['sim', undefined, 'verde'])
  })
  it('se empurrar faria cobrir alguem, ninguem anda e o novo vai para um lugar livre', () => {
    const cheio = documento([...doc.blocos, forma('x', 760, 0)], doc.conectores)
    const d = depois(cheio, opsInserirNaSeta(mesa(cheio), 's', IDS))
    semSobrepor(d)
    expect(caixa(d, 'b')).toEqual(caixa(cheio, 'b'))
  })
  it('seta para um terminal nao tem meio', () => {
    const t = documento([forma('a', 0, 0)], [{ ...seta('s', 'a', 'a'), para: { tipo: 'quadro', id: 'q' } }])
    expect(opsInserirNaSeta(mesa(t), 's', IDS)).toEqual([])
  })
})

describe('lista colada', () => {
  const texto = '- Plano\n  - Fase 1\n    - Tela\n  - Fase 2'
  const colar = (como: ComoColar, doc = documento([]), quadros: Caixa[] = []) => {
    let n = 0
    const r = opsDaLista({ doc, quadros, itens: lerLista(texto), texto, como, em: { x: 100, y: 100 }, novoId: () => `n${n++}` })
    return { ...r, d: depois(doc, r.ops) }
  }
  it('esquema: uma forma por linha, ligadas pelo recuo, sem sobrepor', () => {
    const { d, ids } = colar('esquema')
    expect(d.blocos.map((b) => (b as { texto: string }).texto)).toEqual(['Plano', 'Fase 1', 'Tela', 'Fase 2'])
    expect(d.conectores.map((c) => `${(c.de as { id: string }).id}>${(c.para as { id: string }).id}`)).toEqual([`${ids[0]}>${ids[1]}`, `${ids[1]}>${ids[2]}`, `${ids[0]}>${ids[3]}`])
    expect(d.blocos[0]).toMatchObject({ negrito: true })
    semSobrepor(d)
  })
  it('stickies: um por linha; um bloco so: o texto como veio', () => {
    expect(colar('stickies').d.blocos.map((b) => b.tipo)).toEqual(['sticky', 'sticky', 'sticky', 'sticky'])
    expect(colar('um').d.blocos).toMatchObject([{ tipo: 'texto', texto }])
  })
  it('nao cai em cima do que ja existe nem de um terminal', () => {
    const doc = documento([forma('x', 40, 60)])
    const quadro = { x: 200, y: 0, largura: 400, altura: 300 }
    for (const como of ['esquema', 'stickies', 'um'] as const) {
      const { d, ids } = colar(como, doc, [quadro])
      semSobrepor(d)
      for (const i of ids) expect(cobre(caixa(d, i), quadro)).toBe(false)
    }
  })
})
