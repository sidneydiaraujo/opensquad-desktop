import { describe, expect, it } from 'vitest'
import { areaDoAmpliado, ESQUERDA_COM_GAVETA, estiloDoAmpliado, margemEsquerda, quadroNaTela } from './cartaoAmpliado'

describe('cartao ampliado (F8c)', () => {
  it('a margem da esquerda: normal, ou depois da gaveta solta e aberta; a fixa nao cobre a lousa', () => {
    expect(margemEsquerda(false, false)).toBe(96)
    expect(margemEsquerda(true, false)).toBe(ESQUERDA_COM_GAVETA)
    expect(margemEsquerda(true, true)).toBe(96)
    expect(margemEsquerda(false, true)).toBe(96)
  })

  it('a area fica entre as margens 96 / 74 / 96 / 70', () => {
    expect(areaDoAmpliado({ largura: 1400, altura: 900 }, 96)).toEqual({ left: 96, top: 74, width: 1208, height: 756 })
    expect(areaDoAmpliado({ largura: 1400, altura: 900 }, ESQUERDA_COM_GAVETA).width).toBe(1400 - 388 - 96)
  })

  it('lousa menor que 640x420 usa tudo, com 16 px de folga', () => {
    expect(areaDoAmpliado({ largura: 600, altura: 400 }, 388)).toEqual({ left: 16, top: 16, width: 568, height: 368 })
  })

  it('zoom 100%: o cartao anda do no ate o canto da area, sem escala', () => {
    const area = { left: 96, top: 74, width: 1000, height: 700 }
    const e = estiloDoAmpliado(area, { x: 100, y: 50, zoom: 1 }, { x: 200, y: 300 })
    // no na tela: (300, 350)
    expect(e).toEqual({ left: -204, top: -276, width: 1000, height: 700, transform: 'scale(1)' })
  })

  it('zoom 50%: a tela final e a mesma; o cartao desfaz o zoom da lousa', () => {
    const area = { left: 96, top: 74, width: 1000, height: 700 }
    const vista = { x: 40, y: 20, zoom: 0.5 }
    const e = estiloDoAmpliado(area, vista, { x: 400, y: 200 })
    expect(e.transform).toBe('scale(2)')
    // posicao na tela = no + left * zoom = (40 + 200) + e.left * 0.5 = 96
    expect(vista.x + 400 * vista.zoom + e.left * vista.zoom).toBeCloseTo(96)
    expect(vista.y + 200 * vista.zoom + e.top * vista.zoom).toBeCloseTo(74)
    // largura na tela = width * (1/zoom) * zoom = width
    expect(e.width).toBe(1000)
  })

  it('quadro na tela: ao menos um pedaco dentro da lousa', () => {
    const tela = { largura: 1200, altura: 800 }
    const caixa = { x: 0, y: 0, largura: 400, altura: 300 }
    expect(quadroNaTela(caixa, { x: 0, y: 0, zoom: 1 }, tela)).toBe(true)
    expect(quadroNaTela(caixa, { x: -399, y: 0, zoom: 1 }, tela)).toBe(true)
    expect(quadroNaTela(caixa, { x: -401, y: 0, zoom: 1 }, tela)).toBe(false)
    expect(quadroNaTela(caixa, { x: 1200, y: 0, zoom: 1 }, tela)).toBe(false)
    expect(quadroNaTela({ ...caixa, x: 3000 }, { x: 0, y: 0, zoom: 0.5 }, tela)).toBe(false)
  })
})
