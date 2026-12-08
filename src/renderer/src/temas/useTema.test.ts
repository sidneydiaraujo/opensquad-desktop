import { describe, expect, it } from 'vitest'
import { modoDeCorDoFluxo } from './useTema'

describe('modoDeCorDoFluxo', () => {
  it('o React Flow segue o tema: claro vira light, escuro vira dark', () => {
    expect(modoDeCorDoFluxo('claro')).toBe('light')
    expect(modoDeCorDoFluxo('escuro')).toBe('dark')
  })
})
