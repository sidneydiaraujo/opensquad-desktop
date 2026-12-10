import { describe, expect, it } from 'vitest'
import { textoZoom } from './zoomTexto'

describe('textoZoom (F10)', () => {
  it('escreve o zoom como porcentagem inteira', () => {
    expect(textoZoom(1)).toBe('100%')
    expect(textoZoom(0.74)).toBe('74%')
    expect(textoZoom(2)).toBe('200%')
  })

  it('arredonda ao inteiro mais proximo, sem casas', () => {
    expect(textoZoom(0.2)).toBe('20%')
    expect(textoZoom(0.7449)).toBe('74%')
    expect(textoZoom(0.745)).toBe('75%')
    expect(textoZoom(1.2 * 1.2)).toBe('144%')
  })

  it('valor estranho volta a 100%', () => {
    expect(textoZoom(0)).toBe('100%')
    expect(textoZoom(-1)).toBe('100%')
    expect(textoZoom(Number.NaN)).toBe('100%')
    expect(textoZoom(Number.POSITIVE_INFINITY)).toBe('100%')
  })
})
