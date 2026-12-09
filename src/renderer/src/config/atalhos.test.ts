import { describe, expect, it } from 'vitest'
import { ATALHOS } from './atalhos'

describe('ATALHOS', () => {
  it('tem nome unico e ao menos uma tecla em cada', () => {
    const nomes = ATALHOS.map((a) => a.nome)
    expect(new Set(nomes).size).toBe(nomes.length)
    expect(ATALHOS.every((a) => a.teclas.length > 0)).toBe(true)
  })
  it('traz o Ctrl+, que abre a janela', () => {
    expect(ATALHOS.find((a) => a.nome === 'Configurações')?.teclas).toEqual(['Ctrl', ','])
  })
})
