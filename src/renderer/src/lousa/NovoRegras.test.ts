import { describe, expect, it } from 'vitest'
import { detalheDaConta, estadoDoPasso, iaDaConta } from './NovoRegras'

describe('estadoDoPasso', () => {
  it('os de antes ficam feitos, o da vez e cheio, os de depois esperam', () => {
    expect([1, 2, 3].map((n) => estadoDoPasso(n, 2))).toEqual(['feito', 'vez', 'espera'])
    expect([1, 2, 3].map((n) => estadoDoPasso(n, 3))).toEqual(['feito', 'feito', 'vez'])
    expect([1, 2, 3].map((n) => estadoDoPasso(n, 1))).toEqual(['vez', 'espera', 'espera'])
  })
})

describe('detalheDaConta', () => {
  it('a conta padrao diz que e a mesma do VSCode, sem o uso', () => {
    expect(detalheDaConta('Claude', true, 62)).toBe('Claude · mesma do VSCode')
  })
  it('conta com uso mostra a cota', () => {
    expect(detalheDaConta('Claude', false, 84)).toBe('Claude · 84% da cota')
    expect(detalheDaConta('Claude', false, 0)).toBe('Claude · 0% da cota')
  })
  it('sem uso, so o tipo', () => {
    expect(detalheDaConta('Codex', false, null)).toBe('Codex')
  })
  it('OpenCode (D92): "sem login", mesmo sendo a conta padrao', () => {
    expect(detalheDaConta('OpenCode', true, null, true)).toBe('OpenCode · sem login')
    expect(detalheDaConta('OpenCode', false, null, true)).toBe('OpenCode · sem login')
  })
})

describe('iaDaConta', () => {
  it('nomeia a IA do agente', () => {
    expect(iaDaConta('claude')).toBe('Claude Code')
    expect(iaDaConta('codex')).toBe('Codex')
    expect(iaDaConta('opencode')).toBe('OpenCode')
    expect(iaDaConta(undefined)).toBe('Claude Code')
  })
})
