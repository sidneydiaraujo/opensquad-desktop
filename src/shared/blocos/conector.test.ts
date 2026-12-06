import { describe, expect, it } from 'vitest'
import { conectorPadrao, jaLigados } from './conector'

const A = { tipo: 'bloco' as const, id: 'a' }
const B = { tipo: 'bloco' as const, id: 'b' }
const T = { tipo: 'quadro' as const, id: 't1' }

describe('conectorPadrao', () => {
  it('bloco para bloco: curvo, cheio, seta no fim, cinza', () => {
    expect(conectorPadrao('c1', A, B)).toEqual({
      id: 'c1', de: A, para: B, cor: 'cinza', estilo: 'curvo', traco: 'cheio', setas: 'fim', origem: { de: 'usuario' },
    })
  })
  it('com uma ponta quadro (qualquer lado) e tracejado', () => {
    expect(conectorPadrao('c1', A, T).traco).toBe('tracejado')
    expect(conectorPadrao('c1', T, A).traco).toBe('tracejado')
  })
  it('nao leva o lado da ponta (a ponta e flutuante)', () => {
    expect(conectorPadrao('c1', { ...A, lado: 'cima' }, B).de).toEqual(A)
  })
})

describe('jaLigados', () => {
  const c = conectorPadrao('c1', A, B)
  it('mesmas pontas na mesma direcao: ligados', () => expect(jaLigados([c], A, B)).toBe(true))
  it('direcao contraria nao conta como repetida', () => expect(jaLigados([c], B, A)).toBe(false))
  it('mesmo id com tipo diferente nao confunde', () => expect(jaLigados([c], A, { tipo: 'quadro', id: 'b' })).toBe(false))
})
