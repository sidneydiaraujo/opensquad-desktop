import { describe, expect, it } from 'vitest'
import type { Bloco } from '../../../../shared/blocos'
import { corNoMapa } from './corNoMapa'

const base = { id: 'b', caixa: { x: 0, y: 0, largura: 10, altura: 10 }, z: 0, rev: 0, origem: { de: 'usuario' as const } }

describe('corNoMapa', () => {
  it('sticky, forma e frame usam a propria cor a 60%', () => {
    const sticky: Bloco = { ...base, tipo: 'sticky', texto: '', cor: 'rosa' }
    expect(corNoMapa(sticky)).toBe('color-mix(in srgb, var(--bloco-rosa) 60%, transparent)')
    const frame: Bloco = { ...base, tipo: 'frame', titulo: '', cor: 'verde' }
    expect(corNoMapa(frame)).toContain('--bloco-verde')
  })

  it('texto (sem cor) e bloco que sumiu ficam no cinza-azulado', () => {
    expect(corNoMapa({ ...base, tipo: 'texto', texto: '', tamanho: 'm' })).toBe('#3d4a5c')
    expect(corNoMapa(undefined)).toBe('#3d4a5c')
  })
})
