import { describe, expect, it } from 'vitest'
import {
  CHAVES_PREFERENCIAS,
  completarPreferencias,
  daMigracao,
  ehChavePreferencia,
  lerTextoDasPreferencias,
  limparPreferencias,
  LIMITE_VALOR_PREFERENCIA,
  textoDasPreferencias,
} from './preferencias'

describe('preferencias da tela (Fatia 46)', () => {
  it('a lista fechada tem as chaves que existiam no localStorage, sem repetir', () => {
    expect(new Set(CHAVES_PREFERENCIAS).size).toBe(CHAVES_PREFERENCIAS.length)
    for (const c of ['lousa.contexto', 'lousa.tema', 'lousa.aparencia', 'lousa.fontes', 'lousa.leitor.largura', 'config.juntarTimeDesligado']) {
      expect(ehChavePreferencia(c)).toBe(true)
    }
    expect(ehChavePreferencia('__proto__')).toBe(false)
    expect(ehChavePreferencia(42)).toBe(false)
  })

  it('limpar tira chave fora da lista e valor que nao e texto ou passa do limite, sem mexer nos outros', () => {
    const bruto = {
      'lousa.tema': 'escuro',
      'lousa.destaque': 5,
      'lousa.fontes': 'x'.repeat(LIMITE_VALOR_PREFERENCIA + 1),
      'lousa.gaveta': 'x'.repeat(LIMITE_VALOR_PREFERENCIA),
      fora: 'a',
    }
    const limpo = limparPreferencias(bruto)
    expect(Object.keys(limpo).sort()).toEqual(['lousa.gaveta', 'lousa.tema'])
    expect(limpo['lousa.tema']).toBe('escuro')
    for (const lixo of [null, undefined, 'texto', 7, ['lousa.tema']]) expect(limparPreferencias(lixo)).toEqual({})
  })

  it('completar: o que ja existe ganha; o novo so preenche o que falta', () => {
    expect(completarPreferencias({ 'lousa.tema': 'escuro' }, { 'lousa.tema': 'claro', 'lousa.gaveta': 'pastas', x: 'y' })).toEqual({
      'lousa.tema': 'escuro',
      'lousa.gaveta': 'pastas',
    })
  })

  it('ler o texto do arquivo: ausente, estragado ou fora de forma vira vazio; o texto gravado volta igual', () => {
    expect(lerTextoDasPreferencias(null)).toEqual({})
    expect(lerTextoDasPreferencias('{nao')).toEqual({})
    expect(lerTextoDasPreferencias('[1,2]')).toEqual({})
    const v = { 'lousa.contexto': '{"mostrar":"sempre"}' }
    expect(lerTextoDasPreferencias(textoDasPreferencias(v))).toEqual(v)
  })

  it('migracao: leva so as chaves da lista que o armazenamento antigo tem', () => {
    const antigo: Record<string, string> = { 'lousa.tema': 'escuro', 'lousa.contexto': '{"mostrar":"sempre"}', outra: 'a' }
    expect(daMigracao((c) => antigo[c] ?? null)).toEqual({ 'lousa.tema': 'escuro', 'lousa.contexto': '{"mostrar":"sempre"}' })
    expect(daMigracao(() => null)).toEqual({})
  })
})
