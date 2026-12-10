import { describe, expect, it } from 'vitest'
import type { QuadroSite } from '../../../../shared/model'
import { apelidoEscolhido, apelidoPadrao, apelidosDoSite, apelidoValido, chipsDoLogin, normalizarApelido } from './apelido'

const site = (qual: QuadroSite['qual'], conta: string): QuadroSite => ({
  id: `${qual}-${conta}`,
  qual,
  conta,
  caixa: { x: 0, y: 0, largura: 720, altura: 520 },
})

describe('apelidoValido', () => {
  it('minusculas, numeros e hifen, de 1 a 30 (a regra do main)', () => {
    for (const bom of ['pessoal', 'a', 'trabalho-2', '0', 'a'.repeat(30)]) expect(apelidoValido(bom)).toBe(true)
    for (const ruim of ['', 'Pessoal', 'com espaço', 'a_b', 'a.b', 'ação', 'a'.repeat(31)]) expect(apelidoValido(ruim)).toBe(false)
  })
})

describe('normalizarApelido', () => {
  it('tira acento, poe em minuscula, troca espaco e sublinhado por hifen e corta o resto', () => {
    expect(normalizarApelido('Meu Trabalho')).toBe('meu-trabalho')
    expect(normalizarApelido('Ação_2!')).toBe('acao-2')
    expect(normalizarApelido('a'.repeat(40))).toHaveLength(30)
  })
  it('o resultado de um texto comum e sempre valido (ou vazio)', () => {
    for (const t of ['João da Silva', 'conta #3', 'x']) expect(apelidoValido(normalizarApelido(t))).toBe(true)
    expect(normalizarApelido('!!!')).toBe('')
  })
})

describe('apelidosDoSite e apelidoPadrao', () => {
  const sites = [site('chatgpt', 'pessoal'), site('gemini', 'google'), site('chatgpt', 'trabalho'), site('chatgpt', 'pessoal')]
  it('so os do site, o mais recente primeiro, sem repetir', () => {
    expect(apelidosDoSite(sites, 'chatgpt')).toEqual(['pessoal', 'trabalho'])
    expect(apelidosDoSite(sites, 'gemini')).toEqual(['google'])
    expect(apelidosDoSite(sites, 'grok')).toEqual([])
  })
  it('o padrao e o ultimo usado naquele site, senao "pessoal"', () => {
    expect(apelidoPadrao([site('chatgpt', 'pessoal'), site('chatgpt', 'trabalho')], 'chatgpt')).toBe('trabalho')
    expect(apelidoPadrao(sites, 'grok')).toBe('pessoal')
    expect(apelidoPadrao([site('gemini', 'google')], 'chatgpt')).toBe('pessoal')
  })
})

describe('chipsDoLogin e apelidoEscolhido', () => {
  it('os chips sao os apelidos ja usados no site; sem nenhum, a sugestao "pessoal"', () => {
    expect(chipsDoLogin([site('chatgpt', 'trabalho'), site('chatgpt', 'pessoal')], 'chatgpt')).toEqual(['pessoal', 'trabalho'])
    expect(chipsDoLogin([site('gemini', 'google')], 'chatgpt')).toEqual(['pessoal'])
  })
  it('o campo "Outro apelido" vence o chip; vazio (ou so simbolos) volta ao chip', () => {
    expect(apelidoEscolhido('pessoal', 'Meu Trabalho')).toBe('meu-trabalho')
    expect(apelidoEscolhido('pessoal', '')).toBe('pessoal')
    expect(apelidoEscolhido('pessoal', '!!!')).toBe('pessoal')
  })
})
