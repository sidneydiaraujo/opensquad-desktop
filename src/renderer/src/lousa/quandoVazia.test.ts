import { describe, expect, it } from 'vitest'
import { mostrarLousaVazia } from './quandoVazia'

describe('mostrarLousaVazia', () => {
  it('aparece na lousa limpa', () => {
    expect(mostrarLousaVazia(0, 0)).toBe(true)
  })

  it('some com um quadro', () => {
    expect(mostrarLousaVazia(1, 0)).toBe(false)
  })

  it('some com um bloco, mesmo sem quadro', () => {
    expect(mostrarLousaVazia(0, 1)).toBe(false)
  })

  it('some com quadros e blocos juntos', () => {
    expect(mostrarLousaVazia(2, 5)).toBe(false)
  })
})
