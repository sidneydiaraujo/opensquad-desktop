import type { NodeChange } from '@xyflow/react'
import { describe, expect, it } from 'vitest'
import { documentoVazio, type Bloco } from '../../../../shared/blocos'
import type { NoLousa } from '../notas'
import { montarNosDeBlocos } from './nosDeBlocos'
import { moverDoQueMudou, novoBloco } from './useBlocos'

const sticky = (id: string, x: number): Bloco => ({
  id, tipo: 'sticky', caixa: { x, y: 0, largura: 100, altura: 80 }, z: 0, rev: 0, origem: { de: 'usuario' }, texto: '', cor: 'amarelo',
})
const doc = { ...documentoVazio(), blocos: [sticky('a', 0), sticky('b', 200)] }
const nosDe = (): NoLousa[] => montarNosDeBlocos(doc, { salvarTexto: () => undefined })

describe('moverDoQueMudou', () => {
  it('so manda quem terminou de arrastar e mudou de lugar', () => {
    const nos = nosDe().map((n) => (n.id === 'a' ? { ...n, position: { x: 50, y: 7 } } : n))
    const soltar = (id: string): NodeChange => ({ type: 'position', id, dragging: false })
    const op = moverDoQueMudou([soltar('a'), soltar('b')], nos, doc)
    expect(op).toEqual({ op: 'mover', caixas: [{ id: 'a', caixa: { x: 50, y: 7, largura: 100, altura: 80 } }] })
  })

  it('durante o arraste nao manda nada; solto no mesmo lugar tambem nao', () => {
    const nos = nosDe().map((n) => ({ ...n, position: { x: n.position.x + 3, y: 0 } }))
    expect(moverDoQueMudou([{ type: 'position', id: 'a', dragging: true }], nos, doc)).toBeNull()
    expect(moverDoQueMudou([{ type: 'position', id: 'a', dragging: false }], nosDe(), doc)).toBeNull()
  })

  it('fim do redimensionar leva a caixa nova', () => {
    const nos = nosDe().map((n) => (n.id === 'b' ? { ...n, width: 300, height: 90, style: { width: 300, height: 90 } } : n))
    const op = moverDoQueMudou([{ type: 'dimensions', id: 'b', resizing: false }], nos, doc)
    expect(op).toEqual({ op: 'mover', caixas: [{ id: 'b', caixa: { x: 200, y: 0, largura: 300, altura: 90 } }] })
  })
})

describe('novoBloco', () => {
  it('nasce centrado no ponto, em cima, do usuario e com rev 0', () => {
    const b = novoBloco('sticky', { x: 1000, y: 500 }, 7)
    expect(b).toMatchObject({ tipo: 'sticky', z: 7, rev: 0, origem: { de: 'usuario' }, caixa: { x: 900, y: 400, largura: 200, altura: 200 } })
    expect(b.id).toMatch(/^b_[a-z]{10}$/)
    expect(novoBloco('forma', { x: 0, y: 0 }, 0)).toMatchObject({ tipo: 'forma', forma: 'retangulo' })
    expect(novoBloco('texto', { x: 0, y: 0 }, 0)).toMatchObject({ tipo: 'texto', tamanho: 'm' })
  })
})
