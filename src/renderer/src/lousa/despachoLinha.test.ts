import { describe, expect, it } from 'vitest'
import { donoDaLinha, fimDoConector } from './despachoLinha'
import { BOLINHA_ENTRADA, BOLINHA_SAIDA } from './linhas'

const bloco = { tipo: 'bloco' as const, id: 'b1' }
const quadro = { tipo: 'quadro' as const, id: 't1' }
const ponto = { x: 10, y: 20 }

describe('donoDaLinha', () => {
  it('do agente pela bolinha de saida o dono e o time; o resto e conector', () => {
    expect(donoDaLinha('quadro', BOLINHA_SAIDA)).toBe('time')
    expect(donoDaLinha('quadro', 'conector')).toBe('conector')
    expect(donoDaLinha('bloco', 'conector-direita')).toBe('conector')
    expect(donoDaLinha(undefined, null)).toBe('conector')
  })
  it('a bolinha de entrada do agente tambem e do time (puxar dela nunca vira conector)', () => {
    expect(donoDaLinha('quadro', BOLINHA_ENTRADA)).toBe('time')
    expect(donoDaLinha('bloco', BOLINHA_ENTRADA)).toBe('conector')
  })
})

describe('fimDoConector', () => {
  it('do bloco no vazio vira sticky no ponto', () => {
    expect(fimDoConector(bloco, null, ponto, 50)).toEqual({ faz: 'sticky', ponto })
  })
  it('arraste menor que 10 px nao faz nada', () => {
    expect(fimDoConector(bloco, null, ponto, 9)).toEqual({ faz: 'nada' })
    expect(fimDoConector(bloco, { id: 'b2', tipo: 'bloco' }, ponto, 9)).toEqual({ faz: 'nada' })
  })
  it('soltar no proprio ponto de partida nao faz nada', () => {
    expect(fimDoConector(bloco, { id: 'b1', tipo: 'bloco' }, ponto, 80)).toEqual({ faz: 'nada' })
  })
  it('quadro para quadro avisa', () => {
    expect(fimDoConector(quadro, { id: 't2', tipo: 'quadro' }, ponto, 80).faz).toBe('avisar')
  })
  it('bloco-bloco, bloco-quadro e quadro-bloco ligam', () => {
    expect(fimDoConector(bloco, { id: 'b2', tipo: 'bloco' }, ponto, 80)).toEqual({ faz: 'ligar', para: { tipo: 'bloco', id: 'b2' } })
    expect(fimDoConector(bloco, { id: 't1', tipo: 'quadro' }, ponto, 80)).toEqual({ faz: 'ligar', para: { tipo: 'quadro', id: 't1' } })
    expect(fimDoConector(quadro, { id: 'b1', tipo: 'bloco' }, ponto, 80)).toEqual({ faz: 'ligar', para: { tipo: 'bloco', id: 'b1' } })
  })
})
