import { describe, expect, it } from 'vitest'
import { contaValida, particaoDoSite, siteValido } from './conta'

describe('contaValida (o apelido)', () => {
  it('minusculas, numeros e hifen, de 1 a 30', () => {
    for (const ok of ['pessoal', 'trabalho', 'conta-2', 'a', '1', 'a'.repeat(30)]) expect(contaValida(ok)).toBe(true)
  })

  it('o resto nao passa', () => {
    for (const ruim of ['', 'a'.repeat(31), 'Pessoal', 'com espaço', 'a_b', 'a.b', 'a/b', '..', 'a\\b', 'á', 'a:b', 'a\nb'])
      expect(contaValida(ruim)).toBe(false)
    expect(contaValida(null)).toBe(false)
    expect(contaValida(7)).toBe(false)
    expect(contaValida(undefined)).toBe(false)
  })
})

describe('particaoDoSite', () => {
  it('uma sessao por site e apelido, guardada no disco', () => {
    expect(particaoDoSite('chatgpt', 'pessoal')).toBe('persist:site-chatgpt-pessoal')
    expect(particaoDoSite('gemini', 'trabalho')).toBe('persist:site-gemini-trabalho')
  })

  it('mesmo site e apelido, mesma sessao; qualquer diferenca, outra', () => {
    expect(particaoDoSite('chatgpt', 'a')).toBe(particaoDoSite('chatgpt', 'a'))
    expect(particaoDoSite('chatgpt', 'a')).not.toBe(particaoDoSite('chatgpt', 'b'))
    expect(particaoDoSite('chatgpt', 'a')).not.toBe(particaoDoSite('deepseek', 'a'))
  })

  it('nunca monta o nome com site ou apelido invalido', () => {
    expect(() => particaoDoSite('chatgpt', '../x')).toThrow()
    expect(() => particaoDoSite('outro' as never, 'a')).toThrow()
  })

  it('siteValido: so os tres', () => {
    expect(siteValido('chatgpt')).toBe(true)
    expect(siteValido('gemini')).toBe(true)
    expect(siteValido('https://x.com')).toBe(false)
    expect(siteValido(undefined)).toBe(false)
  })
})
