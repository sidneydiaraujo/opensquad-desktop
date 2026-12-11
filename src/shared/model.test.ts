import { describe, expect, it } from 'vitest'
import { ehClaude, PROVEDORES } from './model'

describe('provedores', () => {
  it('só existem Claude e Codex (Fatia 45, D96)', () => {
    expect([...PROVEDORES]).toEqual(['claude', 'codex'])
  })

  it('ehClaude só para o Claude, e nunca para vazio', () => {
    expect(PROVEDORES.filter(ehClaude)).toEqual(['claude'])
    expect(ehClaude(null)).toBe(false)
    expect(ehClaude(undefined)).toBe(false)
  })
})
