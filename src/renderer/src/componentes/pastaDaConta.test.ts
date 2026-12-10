import { describe, expect, it } from 'vitest'
import { pastaDaConta, seloDaConta, sufixoDaConta } from './pastaDaConta'

describe('sufixoDaConta', () => {
  it('tira acento, caixa e simbolos', () => {
    expect(sufixoDaConta('Trabalho Dev')).toBe('trabalho-dev')
    expect(sufixoDaConta('  Ateliê  Ação! ')).toBe('atelie-acao')
  })

  it('vazio quando nada aproveitavel', () => {
    expect(sufixoDaConta('  !!! ')).toBe('')
  })

  it('corta em 30 e nao deixa hifen na ponta', () => {
    const s = sufixoDaConta('a'.repeat(29) + ' b')
    expect(s.length).toBeLessThanOrEqual(30)
    expect(s.endsWith('-')).toBe(false)
  })
})

describe('pastaDaConta', () => {
  it('claude e codex usam prefixos diferentes', () => {
    expect(pastaDaConta('claude', 'Empresa')).toBe('~\\.claude-empresa')
    expect(pastaDaConta('codex', 'Empresa')).toBe('~\\.codex-empresa')
    expect(pastaDaConta('opencode', 'Grátis')).toBe('~\\.opencode-gratis')
  })

  it('sem nome mostra reticencias', () => {
    expect(pastaDaConta('claude', '')).toBe('~\\.claude-…')
  })
})

describe('seloDaConta', () => {
  it('primeira letra em maiuscula', () => {
    expect(seloDaConta('empresa')).toBe('E')
    expect(seloDaConta('  ótima')).toBe('Ó')
  })

  it('nome vazio nao tem selo', () => {
    expect(seloDaConta('   ')).toBeNull()
  })
})
