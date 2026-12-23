import { afterEach, describe, expect, it, vi } from 'vitest'
import { gravarEm } from './log'
import { atraso, cronometrar, TRAVADA_MS } from './travadas'

describe('travadas', () => {
  afterEach(() => gravarEm(null))

  it('anota so quem segurou o main, uma vez por minuto, e devolve o resultado', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const linhas: string[] = []
    gravarEm((l) => linhas.push(l))
    let relogio = 1_000_000
    const gastar = (ms: number) => () => ((relogio += ms), 'ok')
    expect(cronometrar('a:rapido', gastar(TRAVADA_MS - 1), () => relogio)).toBe('ok')
    expect(cronometrar('a:lento', gastar(900), () => relogio)).toBe('ok')
    cronometrar('a:lento', gastar(900), () => relogio)
    expect(linhas).toHaveLength(1)
    expect(linhas[0]).toContain('a:lento segurou o app por 900 ms')
  })

  it('atraso da batida: pequeno nao conta e PC que dormiu tambem nao', () => {
    expect(atraso(0, 150)).toBe(0)
    expect(atraso(0, 600)).toBe(500)
    expect(atraso(0, 3_600_000)).toBe(0)
  })
})
