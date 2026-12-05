import { describe, expect, it } from 'vitest'
import { CHAVE_MINIMAPA } from './lousa/Minimapa'
import { gravarLigada, lerLigada } from './preferencia'
import { lerRecolhida } from './lateral/recolher'

function memoria(): Pick<Storage, 'getItem' | 'setItem'> {
  const m = new Map<string, string>()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }
}

describe('preferencia liga/desliga (A32, A34)', () => {
  it('minimapa recolhido fica lembrado e nao mexe na lateral', () => {
    const a = memoria()
    expect(lerLigada(CHAVE_MINIMAPA, a)).toBe(false)
    gravarLigada(CHAVE_MINIMAPA, true, a)
    expect(lerLigada(CHAVE_MINIMAPA, a)).toBe(true)
    expect(lerRecolhida(a)).toBe(false)
  })

  it('valor estranho gravado conta como desligado', () => {
    const a = memoria()
    a.setItem(CHAVE_MINIMAPA, 'true')
    expect(lerLigada(CHAVE_MINIMAPA, a)).toBe(false)
  })
})
