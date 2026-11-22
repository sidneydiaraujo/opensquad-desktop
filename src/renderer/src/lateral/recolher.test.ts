import { describe, expect, it } from 'vitest'
import { alternarLateral, aoAlternarLateral, gravarRecolhida, lerRecolhida } from './recolher'

function memoria(): Pick<Storage, 'getItem' | 'setItem'> {
  const m = new Map<string, string>()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }
}

describe('lateral recolhida (A32)', () => {
  it('começa aberta e lembra a escolha', () => {
    const a = memoria()
    expect(lerRecolhida(a)).toBe(false)
    gravarRecolhida(true, a)
    expect(lerRecolhida(a)).toBe(true)
    gravarRecolhida(false, a)
    expect(lerRecolhida(a)).toBe(false)
  })

  it('sem armazenamento ou com erro, volta aberta e nao quebra', () => {
    const quebrado = {
      getItem: () => {
        throw new Error('bloqueado')
      },
      setItem: () => {
        throw new Error('bloqueado')
      },
    }
    expect(lerRecolhida(null)).toBe(false)
    expect(lerRecolhida(quebrado)).toBe(false)
    expect(() => gravarRecolhida(true, quebrado)).not.toThrow()
  })

  it('o pedido do Ctrl+K chega a quem escuta, e parar de escutar funciona', () => {
    let vezes = 0
    const parar = aoAlternarLateral(() => vezes++)
    alternarLateral()
    parar()
    alternarLateral()
    expect(vezes).toBe(1)
  })
})
