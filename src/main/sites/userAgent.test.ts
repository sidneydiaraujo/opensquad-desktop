import { describe, expect, it } from 'vitest'
import { userAgentLimpo } from './userAgent'

const PADRAO =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) lousa-ia/1.4.0 Chrome/140.0.7339.0 Electron/41.10.7 Safari/537.36'

describe('userAgentLimpo', () => {
  it('tira Electron/x.y e o nome do app', () => {
    expect(userAgentLimpo(PADRAO, 'lousa-ia')).toBe(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.7339.0 Safari/537.36',
    )
  })

  it('tira o app mesmo quando o nome do pacote e outro', () => {
    expect(userAgentLimpo(PADRAO, 'Mãozinha')).not.toMatch(/lousa|Electron/i)
  })

  it('um user agent de navegador comum nao muda', () => {
    const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
    expect(userAgentLimpo(chrome, 'lousa-ia')).toBe(chrome)
  })
})
