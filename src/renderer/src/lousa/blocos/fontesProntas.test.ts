import { afterEach, describe, expect, it, vi } from 'vitest'
import { esperarFontes } from './fontesProntas'

describe('esperarFontes', () => {
  afterEach(() => vi.useRealTimers())

  it('resolve quando as fontes ficam prontas, antes do limite', async () => {
    vi.useFakeTimers()
    let feito = false
    void esperarFontes({ ready: Promise.resolve() }, 1000).then(() => (feito = true))
    await vi.advanceTimersByTimeAsync(0)
    expect(feito).toBe(true)
  })

  it('resolve no limite quando as fontes nao carregam', async () => {
    vi.useFakeTimers()
    let feito = false
    void esperarFontes({ ready: new Promise(() => {}) }, 1000).then(() => (feito = true))
    await vi.advanceTimersByTimeAsync(999)
    expect(feito).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(feito).toBe(true)
  })

  it('resolve mesmo se o carregamento falhar ou nao houver document.fonts', async () => {
    await expect(esperarFontes({ ready: Promise.reject(new Error('x')) }, 1000)).resolves.toBeUndefined()
    await expect(esperarFontes(undefined, 1000)).resolves.toBeUndefined()
  })
})
