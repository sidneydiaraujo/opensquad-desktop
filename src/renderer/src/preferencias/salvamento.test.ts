import { describe, expect, it } from 'vitest'
import { horaCurta, textoDoSalvamento } from './salvamento'

describe('texto do Salvar (T46.3)', () => {
  it('hora com dois digitos', () => {
    expect(horaCurta(new Date(2026, 11, 12, 9, 5))).toBe('09:05')
    expect(horaCurta(new Date(2026, 11, 12, 23, 41))).toBe('23:41')
  })

  it('salvo mostra a hora quando ja salvou, e so "Tudo salvo" antes; salvando e erro tem texto proprio', () => {
    expect(textoDoSalvamento({ fase: 'salvo', salvoEm: null })).toBe('Tudo salvo')
    expect(textoDoSalvamento({ fase: 'salvo', salvoEm: new Date(2026, 11, 12, 9, 41) })).toBe('Tudo salvo · 09:41')
    expect(textoDoSalvamento({ fase: 'salvando', salvoEm: null })).toBe('Salvando…')
    expect(textoDoSalvamento({ fase: 'erro', salvoEm: null })).toMatch(/Não deu para salvar/)
  })
})
