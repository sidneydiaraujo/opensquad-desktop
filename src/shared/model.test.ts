import { describe, expect, it } from 'vitest'
import { ehClaude, PROVEDORES, temLogin } from './model'

describe('provedores', () => {
  it('só o OpenCode nasce sem login', () => {
    expect(PROVEDORES.filter((p) => !temLogin(p))).toEqual(['opencode'])
  })

  it('ehClaude só para o Claude, e nunca para vazio', () => {
    expect(PROVEDORES.filter(ehClaude)).toEqual(['claude'])
    expect(ehClaude(null)).toBe(false)
    expect(ehClaude(undefined)).toBe(false)
  })
})
