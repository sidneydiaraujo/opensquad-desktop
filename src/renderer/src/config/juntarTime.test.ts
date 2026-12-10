import { describe, expect, it } from 'vitest'
import { CHAVE_JUNTAR_TIME_DESLIGADO, gravarJuntarTime, juntarTimeLigado } from './juntarTime'

function memoria(): Pick<Storage, 'getItem' | 'setItem'> {
  const m = new Map<string, string>()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }
}

describe('juntarTimeLigado', () => {
  it('sem nada gravado ou sem armazenamento, fica ligado', () => {
    expect(juntarTimeLigado(memoria())).toBe(true)
    expect(juntarTimeLigado(null)).toBe(true)
  })

  it('desligar grava a chave invertida e volta a ligar', () => {
    const a = memoria()
    gravarJuntarTime(false, a)
    expect(a.getItem(CHAVE_JUNTAR_TIME_DESLIGADO)).toBe('1')
    expect(juntarTimeLigado(a)).toBe(false)
    gravarJuntarTime(true, a)
    expect(a.getItem(CHAVE_JUNTAR_TIME_DESLIGADO)).toBe('0')
    expect(juntarTimeLigado(a)).toBe(true)
  })

  it('valor estranho gravado conta como ligado', () => {
    const a = memoria()
    a.setItem(CHAVE_JUNTAR_TIME_DESLIGADO, 'true')
    expect(juntarTimeLigado(a)).toBe(true)
  })

  it('armazenamento que falha deixa ligado', () => {
    const quebrado = {
      getItem: () => {
        throw new Error('sem acesso')
      },
      setItem: () => {
        throw new Error('sem acesso')
      },
    }
    expect(juntarTimeLigado(quebrado)).toBe(true)
    expect(() => gravarJuntarTime(false, quebrado)).not.toThrow()
  })
})
