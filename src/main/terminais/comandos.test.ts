import { describe, expect, it } from 'vitest'
import { comandoAgente, MARCADOR_SEM_PROGRAMA, nomeNoCelular, shellLogin } from './comandos'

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

  it('o OpenCode abre so o `opencode`, sem nenhuma opcao do Claude (D92)', () => {
    expect(comandoAgente('opencode')).toBe('opencode\r')
    const todos = { celular: 'app', modelo: 'opus', esforco: 'max', regra: 'x', mcp: 'C:\\m.json', settings: 'C:\\s.json', pastasExtras: ['C:\\c'] } as const
    expect(comandoAgente('opencode', { id: SESSAO, existe: true }, { ...todos, pastasExtras: ['C:\\c'] })).toBe('opencode\r')
  })
})

describe('shellLogin: confere o programa antes de entrar', () => {
  const comando = (p: 'claude' | 'codex'): string => shellLogin(p).args.at(-1) ?? ''

  it('roda no PowerShell sem perfil, com o comando como ultimo argumento', () => {
    const { arquivo, args } = shellLogin('codex')
    expect(arquivo).toBe('powershell.exe')
    expect(args.slice(0, 3)).toEqual(['-NoLogo', '-NoProfile', '-Command'])
  })

  it('Codex: confere `codex`, entra com `codex login` e sai com o codigo dele', () => {
    expect(comando('codex')).toContain('if (Get-Command codex -ErrorAction SilentlyContinue) { codex login; exit $LASTEXITCODE }')
  })

  it('Claude: confere `claude`, entra com `claude auth login` e sai com o codigo dele', () => {
    expect(comando('claude')).toContain(
      'if (Get-Command claude -ErrorAction SilentlyContinue) { claude auth login; exit $LASTEXITCODE }',
    )
  })

  it('sem o programa: escreve o marcador e sai com 127 (nunca com 0)', () => {
    for (const p of ['claude', 'codex'] as const) {
      expect(comando(p)).toContain('else { Write-Output (')
      expect(comando(p)).toContain('exit 127 }')
    }
  })

  it('OpenCode nao tem login: nao monta comando nenhum (D92)', () => {
    expect(() => shellLogin('opencode')).toThrow('Esta conta não tem login')
  })

  it('o marcador vai montado por concatenacao: o texto inteiro nao esta no comando (nao ecoa)', () => {
    expect(MARCADOR_SEM_PROGRAMA).toBe('LOUSA-SEM-PROGRAMA')
    expect(comando('codex')).not.toContain(MARCADOR_SEM_PROGRAMA)
    expect(comando('codex')).toContain("('LOUSA-SEM-' + 'PROGRAMA')")
  })
})
