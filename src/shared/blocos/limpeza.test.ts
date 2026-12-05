import { describe, expect, it } from 'vitest'
import type { Conector, DocumentoBlocos, Ponta } from '../blocos'
import { conectoresSemQuadro } from './limpeza'

const bloco = (id: string): Ponta => ({ tipo: 'bloco', id })
const quadro = (id: string): Ponta => ({ tipo: 'quadro', id })
const liga = (id: string, de: Ponta, para: Ponta): Conector => ({
  id, de, para, cor: 'cinza', estilo: 'reto', traco: 'tracejado', setas: 'fim', origem: { de: 'usuario' },
})
const doc = (conectores: Conector[]): DocumentoBlocos => ({ versao: 1, blocos: [], conectores })

describe('conectoresSemQuadro', () => {
  it('acha a linha cujo quadro saiu, de qualquer lado', () => {
    const d = doc([
      liga('k1', bloco('a'), quadro('q1')),
      liga('k2', quadro('q2'), bloco('a')),
      liga('k3', bloco('a'), quadro('q3')),
    ])
    expect(conectoresSemQuadro(d, new Set(['q3']))).toEqual(['k1', 'k2'])
  })
  it('linha entre blocos nunca entra', () => {
    expect(conectoresSemQuadro(doc([liga('k1', bloco('a'), bloco('b'))]), new Set())).toEqual([])
  })
  it('todos os quadros vivos: nada a limpar', () => {
    expect(conectoresSemQuadro(doc([liga('k1', bloco('a'), quadro('q1'))]), new Set(['q1']))).toEqual([])
  })
})
