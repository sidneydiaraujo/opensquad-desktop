import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// O vitest roda em node: um "navegador" minimo, so com o que o layoutVivo toca.
let quadros: (() => void)[] = []
const consultas: string[] = []
const rect = { left: 1, top: 2, width: 300, height: 200 }

beforeEach(() => {
  quadros = []
  consultas.length = 0
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => quadros.push(fn))
  vi.stubGlobal('cancelAnimationFrame', () => undefined)
  vi.stubGlobal('window', { setTimeout: () => 0, clearTimeout: () => undefined })
  vi.stubGlobal('document', {
    querySelectorAll: (seletor: string) => {
      consultas.push(seletor)
      return []
    },
  })
  vi.resetModules()
})

afterEach(() => vi.unstubAllGlobals())

const rodarQuadro = (): void => {
  const fila = quadros
  quadros = []
  fila.forEach((f) => f())
}

describe('medirNoQuadro', () => {
  it('varios sites no mesmo quadro: um requestAnimationFrame e uma consulta de flutuantes e de sobreposicoes', async () => {
    const { medirNoQuadro } = await import('./layoutVivo')
    let chamadas = 0
    for (let i = 0; i < 6; i++) {
      medirNoQuadro((m) => {
        chamadas++
        m.flutuantes()
        m.sobreposto()
      })
    }
    expect(quadros).toHaveLength(1)
    rodarQuadro()
    expect(chamadas).toBe(6)
    expect(consultas.filter((c) => c.includes('data-sobre-lousa'))).toHaveLength(1)
    expect(consultas.filter((c) => c.includes('aria-modal'))).toHaveLength(1)
  })

  it('a area da lousa e medida uma vez por elemento, mesmo com varios sites perguntando', async () => {
    const { medirNoQuadro } = await import('./layoutVivo')
    let leituras = 0
    const el = { getBoundingClientRect: () => (leituras++, rect) } as unknown as Element
    const vistos: unknown[] = []
    for (let i = 0; i < 5; i++) medirNoQuadro((m) => vistos.push(m.area(el)))
    rodarQuadro()
    expect(leituras).toBe(1)
    expect(vistos[0]).toEqual({ x: 1, y: 2, largura: 300, altura: 200 })
    expect(new Set(vistos).size).toBe(1)
  })

  it('cancelar tira o pedido; sem pedidos o quadro nao roda nada; pedido novo vale no quadro seguinte', async () => {
    const { medirNoQuadro } = await import('./layoutVivo')
    const fn = vi.fn()
    medirNoQuadro(fn)()
    rodarQuadro()
    expect(fn).not.toHaveBeenCalled()
    medirNoQuadro(fn)
    rodarQuadro()
    expect(fn).toHaveBeenCalledTimes(1)
    medirNoQuadro(fn)
    expect(quadros).toHaveLength(1)
  })

  it('a medida e preguicosa: quem nao pergunta nao paga a consulta', async () => {
    const { medirNoQuadro } = await import('./layoutVivo')
    medirNoQuadro(() => undefined)
    rodarQuadro()
    expect(consultas).toEqual([])
  })
})
