import { beforeEach, describe, expect, it } from 'vitest'
import { gravarPreferencia, lerPreferencia, usarPreferenciasDeTeste } from '../preferencias/loja'
import { barraRecolhida, escolherJeitoDaBarra, jeitoDaBarra } from './barra'

beforeEach(() => usarPreferenciasDeTeste())

describe('jeito da barra (D113)', () => {
  it('de fabrica e fixa; texto estragado tambem', () => {
    expect(jeitoDaBarra()).toBe('fixa')
    gravarPreferencia('lousa.barra', '{{')
    expect(jeitoDaBarra()).toBe('fixa')
  })
  it('a escolha fica guardada', () => {
    escolherJeitoDaBarra('recolhe')
    expect(lerPreferencia('lousa.barra')).toBe('recolhe')
    expect(jeitoDaBarra()).toBe('recolhe')
    escolherJeitoDaBarra('fixa')
    expect(jeitoDaBarra()).toBe('fixa')
  })
  it('fixa nunca recolhe; a que recolhe fica aberta com o mouse perto ou com algo dela aberto', () => {
    expect(barraRecolhida('fixa', false, false)).toBe(false)
    expect(barraRecolhida('recolhe', false, false)).toBe(true)
    expect(barraRecolhida('recolhe', true, false)).toBe(false)
    expect(barraRecolhida('recolhe', false, true)).toBe(false)
  })
})
