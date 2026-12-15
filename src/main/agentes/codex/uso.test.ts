import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { conversaMaisNova, ultimoUso } from './uso'

const ID = (n: number): string => `01a27ad1-99bc-7f41-a76e-3d321ec1837${n}`

describe('uso do Codex sem quadro aberto (T48.6)', () => {
  it('conversaMaisNova: o dia mais novo e, nele, o arquivo de hora mais tarde', () => {
    const pastas: Record<string, string[]> = {
      [join('H', 'sessions')]: ['2026', 'lixo'],
      [join('H', 'sessions', '2026')]: ['11', '12'],
      [join('H', 'sessions', '2026', '12')]: ['14', '15'],
      [join('H', 'sessions', '2026', '12', '15')]: [`rollout-2026-12-15T09-00-00-${ID(1)}.jsonl`, `rollout-2026-12-15T14-00-00-${ID(2)}.jsonl`, 'outro.txt'],
    }
    const disco = { listar: (p: string) => pastas[p] ?? [] }
    expect(conversaMaisNova('H', disco)).toBe(join('H', 'sessions', '2026', '12', '15', `rollout-2026-12-15T14-00-00-${ID(2)}.jsonl`))
    expect(conversaMaisNova('X', disco)).toBeNull()
  })

  it('ultimoUso: o token_count mais recente com limites, com a hora dele', () => {
    const linha = (ts: string, usado: number): string =>
      JSON.stringify({ timestamp: ts, type: 'event_msg', payload: { type: 'token_count', rate_limits: { primary: { used_percent: usado, window_minutes: 300 } } } })
    const texto = [
      'pedaco cortado de linha"rate_limits"',
      linha('2026-12-15T20:00:00.000Z', 10),
      linha('2026-12-15T20:05:00.000Z', 14),
      JSON.stringify({ timestamp: '2026-12-15T20:06:00.000Z', type: 'event_msg', payload: { type: 'token_count', rate_limits: null } }),
      '',
    ].join('\n')
    expect(ultimoUso(texto)).toEqual({
      modelo: null,
      esforco: null,
      contexto: null,
      limites: { cincoHoras: { usado: 14, zeraEm: null }, semana: null },
      quando: Date.parse('2026-12-15T20:05:00.000Z'),
    })
    expect(ultimoUso('nada aqui')).toBeNull()
  })
})
