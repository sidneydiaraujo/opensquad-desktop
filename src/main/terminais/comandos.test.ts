import { describe, expect, it } from 'vitest'
import { comandoAgente, nomeNoCelular } from './comandos'

const SESSAO = '6d6af6e2-54e2-4c60-905c-497cd36f8073'

describe('nomeNoCelular (A33)', () => {
  it('fica numa linha, sem aspas duplas e sem espacos sobrando', () => {
    expect(nomeNoCelular('app ·\r\n "Revisor"  ')).toBe('app · Revisor')
  })

  it('traco na frente sai: o Claude leria como outra opcao', () => {
    expect(nomeNoCelular('--resume x')).toBe('resume x')
  })

  it('ate 60 letras; vazio vira null', () => {
    expect(nomeNoCelular('a'.repeat(80))).toHaveLength(60)
    expect(nomeNoCelular(' - \n')).toBeNull()
  })
})

describe('comandoAgente: celular (A33, D71)', () => {
  it('liga o --remote-control com o nome em texto literal, antes do --resume', () => {
    expect(comandoAgente('claude', { id: SESSAO, existe: true }, { celular: "app · O'Neil" })).toBe(
      `claude --remote-control 'app · O''Neil' --resume ${SESSAO}\r`,
    )
  })

  it('depois do --add-dir, que engole o que nao e opcao (D68)', () => {
    expect(comandoAgente('claude', undefined, { pastasExtras: ['C:\\comp'], celular: 'app · Claude 1' })).toBe(
      "claude --add-dir 'C:\\comp' --remote-control 'app · Claude 1'\r",
    )
  })

  it('nome que ficou vazio: sem a opcao (sem nome ela tomaria o que vem depois)', () => {
    expect(comandoAgente('claude', undefined, { celular: '"--"' })).toBe('claude\r')
  })

  it('o Codex nao tem a opcao', () => {
    expect(comandoAgente('codex', undefined, { celular: 'app' })).toBe('codex\r')
  })
})
