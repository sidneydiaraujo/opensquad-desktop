import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { JANELA_DO_LOTE_MS, LoteDeSaida } from './lote'

describe('LoteDeSaida', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())
  const montar = () => {
    const saiu: string[] = []
    return { saiu, lote: new LoteDeSaida((id, d) => saiu.push(`${id}:${d}`)) }
  }

  it('o primeiro sai na hora; os seguintes saem juntos, na ordem', () => {
    const { saiu, lote } = montar()
    for (const d of ['a', 'b', 'c']) lote.anotar('t1', d)
    expect(saiu).toEqual(['t1:a'])
    vi.advanceTimersByTime(JANELA_DO_LOTE_MS)
    expect(saiu).toEqual(['t1:a', 't1:bc'])
    lote.anotar('t1', 'd')
    vi.advanceTimersByTime(JANELA_DO_LOTE_MS)
    expect(saiu).toEqual(['t1:a', 't1:bc', 't1:d'])
  })

  it('quieto por uma janela, o proximo volta a sair na hora; um terminal nao espera o outro', () => {
    const { saiu, lote } = montar()
    lote.anotar('t1', 'a')
    lote.anotar('t2', 'x')
    vi.advanceTimersByTime(JANELA_DO_LOTE_MS * 2)
    lote.anotar('t1', 'b')
    expect(saiu).toEqual(['t1:a', 't2:x', 't1:b'])
  })

  it('despejar manda ja e nada chega em dobro; lote cheio nao espera', () => {
    const { saiu, lote } = montar()
    lote.anotar('t1', 'a')
    lote.anotar('t1', 'b')
    lote.despejar('t1')
    vi.advanceTimersByTime(100)
    expect(saiu).toEqual(['t1:a', 't1:b'])
    lote.anotar('t1', 'c')
    lote.anotar('t1', 'x'.repeat(64_000))
    expect(saiu).toHaveLength(4)
  })
})
