import { describe, expect, it } from 'vitest'
import type { Conector, DocumentoBlocos } from '../../../../shared/blocos'
import type { NoLousa } from '../nos'
import {
  COR_CONTEXTO,
  COR_HEX,
  chaveDosTamanhos,
  corDoConector,
  montarArestasConectores,
  tamanhosDaChave,
  tamanhosDosNos,
  type ArestaConector,
} from './arestasConectores'

function conector(extra: Partial<Conector> = {}): Conector {
  return {
    id: 'c1',
    de: { tipo: 'bloco', id: 'b1' },
    para: { tipo: 'bloco', id: 'b2' },
    cor: 'verde',
    estilo: 'reto',
    traco: 'cheio',
    setas: 'fim',
    origem: { de: 'usuario' },
    ...extra,
  }
}

const doc = (...conectores: Conector[]): DocumentoBlocos => ({ versao: 1, blocos: [], conectores })
const tamanhos = new Map([
  ['b1', { largura: 200, altura: 100 }],
  ['b2', { largura: 120, altura: 80 }],
  ['t1', { largura: 640, altura: 380 }],
])
const porId = (arestas: ArestaConector[]): Map<string, ArestaConector> => new Map(arestas.map((a) => [a.id, a]))

describe('montarArestasConectores', () => {
  it('liga o centro das duas pontas, abaixo dos quadros, com os dados para o desenho', () => {
    const [a] = montarArestasConectores(doc(conector()), tamanhos)
    expect(a).toMatchObject({
      id: 'c1',
      type: 'conector',
      source: 'b1',
      target: 'b2',
      sourceHandle: 'centro',
      targetHandle: 'centro',
      data: { de: { largura: 200, altura: 100 }, para: { largura: 120, altura: 80 }, contexto: false },
    })
    expect(a?.zIndex).toBeLessThan(0)
  })

  it('cada setas da a ponta certa; o desenho e o tamanho vem do conector', () => {
    const casos = { fim: [false, true], inicio: [true, false], ambas: [true, true], nenhuma: [false, false] } as const
    for (const [setas, [inicio, fim]] of Object.entries(casos)) {
      const [a] = montarArestasConectores(doc(conector({ setas: setas as Conector['setas'], pontaDe: 'bola', espessura: 'grossa' })), tamanhos)
      expect(a?.markerStart).toBe(inicio ? 'ponta-bola-grossa' : undefined)
      expect(a?.markerEnd).toBe(fim ? 'ponta-seta-grossa' : undefined)
    }
  })

  it('seta que toca um ramo recolhido some com ele', () => {
    const base = { rev: 1, caixa: { x: 0, y: 0, largura: 200, altura: 100 }, z: 1, cor: 'cinza' as const, origem: { de: 'usuario' as const }, tipo: 'sticky' as const, texto: '' }
    const d = { ...doc(conector(), conector({ id: 'c2', de: { tipo: 'bloco', id: 'b2' }, para: { tipo: 'quadro', id: 't1' } })), blocos: [{ ...base, id: 'b1' }, { ...base, id: 'b2' }] }
    expect(montarArestasConectores(d, tamanhos)).toHaveLength(2)
    const recolhido = { ...d, blocos: [{ ...base, id: 'b1', recolhido: true }, { ...base, id: 'b2' }] }
    expect(montarArestasConectores(recolhido, tamanhos)).toEqual([])
  })

  it('ponta num quadro e linha de contexto, na cor do brilho', () => {
    const [a] = montarArestasConectores(doc(conector({ para: { tipo: 'quadro', id: 't1' } })), tamanhos)
    expect(a?.data?.contexto).toBe(true)
    expect(corDoConector(a!.data!.conector, true)).toBe(COR_CONTEXTO)
  })

  it('ponta que nao esta nos tamanhos nao vira aresta', () => {
    const arestas = montarArestasConectores(doc(conector({ para: { tipo: 'quadro', id: 'nao-montado' } }), conector({ id: 'c2' })), tamanhos)
    expect(arestas.map((a) => a.id)).toEqual(['c2'])
  })

  it('reusa o mesmo objeto quando conector e tamanhos nao mudaram', () => {
    const c = conector()
    const d = doc(c)
    const antes = montarArestasConectores(d, tamanhos)
    const depois = montarArestasConectores(d, new Map(tamanhos), porId(antes))
    expect(depois[0]).toBe(antes[0])
  })

  it('remonta quando o conector ou um tamanho muda', () => {
    const c = conector()
    const antes = porId(montarArestasConectores(doc(c), tamanhos))
    const outroConector = montarArestasConectores(doc({ ...c, cor: 'azul' }), tamanhos, antes)
    expect(outroConector[0]).not.toBe(antes.get('c1'))
    expect(corDoConector(outroConector[0]!.data!.conector, false)).toBe(COR_HEX.azul)
    const maior = new Map(tamanhos).set('b2', { largura: 300, altura: 80 })
    const outroTamanho = montarArestasConectores(doc(c), maior, antes)
    expect(outroTamanho[0]).not.toBe(antes.get('c1'))
    expect(outroTamanho[0]?.data?.para.largura).toBe(300)
  })
})

describe('tamanhosDosNos', () => {
  it('measured vale mais que width/height, que valem mais que style', () => {
    const data = { bloco: { tipo: 'sticky' } }
    const nos = [
      { id: 'a', type: 'bloco', position: { x: 0, y: 0 }, data, measured: { width: 10, height: 20 }, width: 1, height: 2 },
      { id: 'b', type: 'bloco', position: { x: 0, y: 0 }, data: { bloco: { tipo: 'forma', forma: 'losango' } }, width: 30, height: 40, style: { width: 3, height: 4 } },
      { id: 'c', type: 'quadro', position: { x: 0, y: 0 }, data: {}, style: { width: 50, height: 60 } },
      { id: 'd', type: 'bloco', position: { x: 0, y: 0 }, data },
    ] as unknown as NoLousa[]
    const t = tamanhosDosNos(nos)
    expect(t.get('a')).toEqual({ largura: 10, altura: 20 })
    expect(t.get('b')).toEqual({ largura: 30, altura: 40, forma: 'losango' })
    expect(t.get('c')).toEqual({ largura: 50, altura: 60 })
    expect(t.has('d')).toBe(false)
  })

  it('a chave muda com o tamanho e nao com a posicao', () => {
    const no = { id: 'a', type: 'bloco', position: { x: 0, y: 0 }, data: { bloco: { tipo: 'sticky' } }, width: 10, height: 20 }
    const chave = chaveDosTamanhos(tamanhosDosNos([no] as unknown as NoLousa[]))
    const movido = chaveDosTamanhos(tamanhosDosNos([{ ...no, position: { x: 99, y: 9 } }] as unknown as NoLousa[]))
    const maior = chaveDosTamanhos(tamanhosDosNos([{ ...no, width: 11 }] as unknown as NoLousa[]))
    expect(movido).toBe(chave)
    expect(maior).not.toBe(chave)
    expect(tamanhosDaChave(chave)).toEqual(new Map([['a', { largura: 10, altura: 20 }]]))
  })
})
