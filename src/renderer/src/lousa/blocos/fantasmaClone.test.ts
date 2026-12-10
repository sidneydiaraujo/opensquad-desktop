import { describe, expect, it } from 'vitest'
import type { Bloco } from '../../../../shared/blocos'
import { fantasmaDoClone } from './fantasmaClone'

const sticky = (id: string, x: number, y: number): Bloco => ({
  id,
  tipo: 'sticky',
  texto: 'x',
  cor: 'rosa',
  caixa: { x, y, largura: 100, altura: 80 },
  z: 0,
  rev: 0,
  origem: { de: 'usuario' },
})
const frame = (id: string): Bloco =>
  ({ id, tipo: 'frame', titulo: 'F', cor: 'cinza', caixa: { x: 0, y: 0, largura: 400, altura: 400 }, z: 0, rev: 0, origem: { de: 'usuario' } }) as Bloco

describe('fantasmaDoClone', () => {
  it('fica um vao ao lado, do tamanho do bloco', () => {
    const a = sticky('a', 10, 20)
    expect(fantasmaDoClone([a], 'a', 'direita')).toEqual({ dx: 160, dy: 0, largura: 100, altura: 80 })
    expect(fantasmaDoClone([a], 'a', 'esquerda')).toEqual({ dx: -160, dy: 0, largura: 100, altura: 80 })
    expect(fantasmaDoClone([a], 'a', 'baixo')).toEqual({ dx: 0, dy: 140, largura: 100, altura: 80 })
    expect(fantasmaDoClone([a], 'a', 'cima')).toEqual({ dx: 0, dy: -140, largura: 100, altura: 80 })
  })
  it('anda mais um passo se o lugar esta ocupado (o mesmo calculo do clique)', () => {
    const a = sticky('a', 0, 0)
    expect(fantasmaDoClone([a, sticky('o', 160, 0), frame('f')], 'a', 'direita')?.dx).toBe(320)
  })
  it('frame e bloco que nao existe nao tem fantasma', () => {
    expect(fantasmaDoClone([frame('f')], 'f', 'direita')).toBeNull()
    expect(fantasmaDoClone([], 'x', 'direita')).toBeNull()
  })
})
