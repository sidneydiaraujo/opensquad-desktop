import { describe, expect, it } from 'vitest'
import type { UsoConta } from '../../../shared/model'
import { contasPro, ehContaPro, nivelDoUso, quandoZera, textoVisto, textoZera, vistaDoUso } from './uso'

const MIN = 60_000
// terca 20/10/2026 10:00, hora local
const agora = new Date(2026, 9, 20, 10, 0).getTime()
const sexta = new Date(2026, 9, 23, 9, 0).getTime()

describe('textoZera', () => {
  it('menos de uma hora', () => {
    expect(textoZera(agora + 35 * MIN, agora)).toBe('zera em 35 min')
  })
  it('horas e minutos', () => {
    expect(textoZera(agora + 130 * MIN, agora)).toBe('zera em 2h10')
    expect(textoZera(agora + 125 * MIN, agora)).toBe('zera em 2h05')
  })
  it('mais de um dia: dia da semana e hora', () => {
    expect(textoZera(sexta, agora)).toBe('zera sex 09:00')
  })
})

describe('textoVisto', () => {
  it('agora, minutos e horas', () => {
    expect(textoVisto(agora - 20_000, agora)).toBe('visto agora')
    expect(textoVisto(agora - 12 * MIN, agora)).toBe('visto há 12 min')
    expect(textoVisto(agora - 130 * MIN, agora)).toBe('visto há 2 h')
  })
})

describe('nivelDoUso', () => {
  it('muda em 70 e 90', () => {
    expect([69, 70, 89, 90].map(nivelDoUso)).toEqual(['normal', 'alerta', 'alerta', 'perigo'])
  })
})

describe('vistaDoUso', () => {
  const uso = {
    perfilId: 'p',
    cincoHoras: { usado: 42, zeraEm: agora + 130 * MIN },
    semana: { usado: 18, zeraEm: sexta },
    quando: agora - 12 * MIN,
  }
  it('as duas linhas do balao', () => {
    const vista = vistaDoUso(uso, agora)
    expect(vista?.linhas).toEqual(['Sessão 42% · zera em 2h10', 'Semana 18% · zera sex 09:00'])
    expect(vista?.visto).toBe('visto há 12 min')
    expect(vista?.velho).toBe(false)
  })
  it('o mostrador da barra de cima (A4): numero, nivel e quando zera, curto', () => {
    expect(vistaDoUso(uso, agora)?.barras).toEqual([
      { nome: 'Sessão', usado: 42, nivel: 'normal', zera: '2h10', zeraTexto: 'zera em 2h10' },
      { nome: 'Semana', usado: 18, nivel: 'normal', zera: 'sex 09:00', zeraTexto: 'zera sex 09:00' },
    ])
    const perto = { ...uso, cincoHoras: { usado: 93, zeraEm: null } }
    expect(vistaDoUso(perto, agora)?.barras[0]).toEqual({
      nome: 'Sessão',
      usado: 93,
      nivel: 'perigo',
      zera: null,
      zeraTexto: null,
    })
  })
  it('mais de 1 h: velho', () => {
    expect(vistaDoUso({ ...uso, quando: agora - 61 * MIN }, agora)?.velho).toBe(true)
  })
  it('a sessao que ja zerou fica em 0%', () => {
    expect(vistaDoUso(uso, agora + 131 * MIN)?.linhas[0]).toBe('Sessão 0%')
  })
  it('sem dado ou sem limites: nada', () => {
    expect(vistaDoUso(undefined, agora)).toBeNull()
    expect(vistaDoUso({ ...uso, cincoHoras: null, semana: null }, agora)).toBeNull()
  })
})

describe('quandoZera', () => {
  it('curto, sem o "zera em"', () => {
    expect(quandoZera(agora + 35 * MIN, agora)).toBe('35 min')
    expect(quandoZera(agora + 124 * MIN, agora)).toBe('2h04')
    expect(quandoZera(sexta, agora)).toBe('sex 09:00')
  })
  it('ja passou: 0 min', () => {
    expect(quandoZera(agora - MIN, agora)).toBe('0 min')
  })
})

describe('conta PRO (F44)', () => {
  const uso = (perfilId: string, extra: Partial<UsoConta> = {}): UsoConta => ({
    perfilId,
    cincoHoras: { usado: 2, zeraEm: agora + 287 * MIN },
    semana: { usado: 0, zeraEm: sexta },
    quando: agora,
    ...extra,
  })
  const perfis = [
    { id: 'principal', provedor: 'claude' as const },
    { id: 'empresa', provedor: 'claude' as const },
    { id: 'codex', provedor: 'codex' as const },
  ]

  it('ehContaPro: so quem tem vista do uso', () => {
    expect(ehContaPro(vistaDoUso(uso('a'), agora))).toBe(true)
    expect(ehContaPro(vistaDoUso(undefined, agora))).toBe(false)
    expect(ehContaPro(vistaDoUso(uso('a', { cincoHoras: null, semana: null }), agora))).toBe(false)
    expect(ehContaPro(null)).toBe(false)
  })

  it('contasPro: so as com dado de limite, na ordem das contas', () => {
    const usos = new Map([['principal', uso('principal')], ['empresa', uso('empresa', { cincoHoras: null, semana: null })]])
    expect(contasPro(perfis, usos, agora).map((c) => c.perfil.id)).toEqual(['principal'])
    usos.set('empresa', uso('empresa', { semana: null }))
    expect(contasPro(perfis, usos, agora).map((c) => c.perfil.id)).toEqual(['principal', 'empresa'])
  })

  it('contasPro: o Codex com dado entra (T48.6); sem nenhum dado e sem login, lista vazia', () => {
    const usos = new Map([['codex', uso('codex')]])
    expect(contasPro(perfis, usos, agora).map((c) => c.perfil.id)).toEqual(['codex'])
    expect(contasPro(perfis, new Map(), agora)).toEqual([])
  })

  it('contasPro: conta logada sem dado ainda entra com vista null; deslogada sem dado fica de fora', () => {
    const comLogin = [
      { id: 'principal', provedor: 'claude' as const, conta: { logado: true } },
      { id: 'codex', provedor: 'codex' as const, conta: { logado: true } },
      { id: 'velha', provedor: 'claude' as const, conta: { logado: false } },
    ]
    const usos = new Map([['codex', uso('codex')]])
    const lista = contasPro(comLogin, usos, agora)
    expect(lista.map((c) => [c.perfil.id, c.vista === null])).toEqual([
      ['principal', true],
      ['codex', false],
    ])
  })

  it('contasPro: dado muito velho continua PRO (so fica cinza)', () => {
    const velho = new Map([['principal', uso('principal', { quando: agora - 120 * MIN })]])
    const [conta] = contasPro(perfis, velho, agora)
    expect(conta?.vista?.velho).toBe(true)
  })
})
