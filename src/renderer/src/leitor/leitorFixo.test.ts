import { describe, expect, it } from 'vitest'
import { CHAVE_LEITOR_FIXO, gravarLeitorFixo, larguraParaCss, lerLeitorFixo } from './leitorFixo'

function memoria(): Pick<Storage, 'getItem' | 'setItem'> {
  const m = new Map<string, string>()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }
}

describe('leitor fixo (alfinete)', () => {
  it('sem nada gravado o leitor flutua (solto)', () => {
    expect(lerLeitorFixo(memoria())).toBe(false)
    expect(lerLeitorFixo(null)).toBe(false)
  })

  it('lembra fixo e solto, e o valor mora na chave propria (nao se mistura com a da gaveta)', () => {
    const a = memoria()
    gravarLeitorFixo(true, a)
    expect(lerLeitorFixo(a)).toBe(true)
    expect(a.getItem(CHAVE_LEITOR_FIXO)).toBe('sim')
    expect(a.getItem('lousa.gavetaFixa')).toBeNull()
    gravarLeitorFixo(false, a)
    expect(lerLeitorFixo(a)).toBe(false)
  })

  it('valor estranho gravado vale como solto', () => {
    const a = memoria()
    a.setItem(CHAVE_LEITOR_FIXO, '1')
    expect(lerLeitorFixo(a)).toBe(false)
  })

  it('armazenamento que quebra nao derruba nada', () => {
    const quebrado = {
      getItem: () => {
        throw new Error('sem acesso')
      },
      setItem: () => {
        throw new Error('sem acesso')
      },
    }
    expect(lerLeitorFixo(quebrado)).toBe(false)
    expect(() => gravarLeitorFixo(true, quebrado)).not.toThrow()
    expect(() => gravarLeitorFixo(true, null)).not.toThrow()
  })

  it('a largura vai ao CSS em pixels inteiros e nunca negativa', () => {
    expect(larguraParaCss(560)).toBe('560px')
    expect(larguraParaCss(560.6)).toBe('561px')
    expect(larguraParaCss(-5)).toBe('0px')
    expect(larguraParaCss(Number.NaN)).toBe('0px')
  })
})
