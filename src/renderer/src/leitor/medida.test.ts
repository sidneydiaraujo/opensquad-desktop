import { describe, expect, it } from 'vitest'
import { LARGURA_COMPUTADOR, medidaDaPagina } from './medida'

describe('medidaDaPagina', () => {
  it('computador: painel estreito encolhe o desenho, nunca a largura da pagina', () => {
    const m = medidaDaPagina('computador', { largura: 683, altura: 400 })
    expect(m).toEqual({ largura: LARGURA_COMPUTADOR, altura: 800, escala: 0.5 })
    expect(medidaDaPagina('computador', { largura: 1900, altura: 900 })).toEqual({ largura: 1900, altura: 900, escala: 1 })
  })

  it('celular: tamanho de celular, menor so se nao couber', () => {
    expect(medidaDaPagina('celular', { largura: 1000, altura: 900 }).escala).toBe(1)
    expect(medidaDaPagina('celular', { largura: 1000, altura: 422 })).toEqual({ largura: 390, altura: 844, escala: 0.5 })
  })
})
