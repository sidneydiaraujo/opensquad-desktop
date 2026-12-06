import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { insistirNoFoco } from './focoInsistente'

describe('insistirNoFoco', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('tenta de novo ate o campo existir e pegar o foco, e para', () => {
    let campo: { focus: () => void } | null = null
    let ativo: unknown = null
    const foco = vi.fn(() => {
      // o campo so aceita o foco na terceira tentativa (no ainda escondido antes disso)
      if (foco.mock.calls.length >= 3) ativo = campo
    })
    insistirNoFoco(() => campo, () => ativo)
    vi.advanceTimersByTime(120) // 2 ciclos sem campo nenhum
    expect(foco).not.toHaveBeenCalled()
    campo = { focus: foco }
    vi.advanceTimersByTime(60 * 6)
    expect(foco).toHaveBeenCalledTimes(3)
  })

  it('desiste depois do maximo de tentativas', () => {
    const foco = vi.fn()
    insistirNoFoco(() => ({ focus: foco }), () => null, { tentativas: 5 })
    vi.advanceTimersByTime(60 * 50)
    expect(foco).toHaveBeenCalledTimes(6)
  })

  it('o cancelamento da limpeza do efeito para as tentativas', () => {
    const foco = vi.fn()
    const parar = insistirNoFoco(() => ({ focus: foco }), () => null)
    vi.advanceTimersByTime(60)
    parar()
    vi.advanceTimersByTime(60 * 10)
    expect(foco).toHaveBeenCalledTimes(1)
  })
})
