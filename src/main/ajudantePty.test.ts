import { describe, expect, it, vi } from 'vitest'
import { atenderAjudantePty, chamadaDoAjudante } from './ajudantePty'

const EXE = 'C:\\Programas\\lousa-ia\\Maozinha.exe'
const AGENTE = 'C:\\Programas\\lousa-ia\\resources\\app.asar\\node_modules\\node-pty\\lib\\conpty_console_list_agent'

describe('chamadaDoAjudante', () => {
  it('reconhece o fork do node-pty e pega o pid do shell', () => {
    expect(chamadaDoAjudante([EXE, AGENTE, '4321'])).toEqual({ pid: 4321 })
    expect(chamadaDoAjudante([EXE, `${AGENTE}.js`, '77'])).toEqual({ pid: 77 })
    expect(chamadaDoAjudante([EXE, '--user-data-dir=C:\\x', AGENTE.replace(/\\/g, '/'), '9'])).toEqual({ pid: 9 })
  })

  it('pid ausente ou estranho vira null, mas ainda e o ajudante', () => {
    expect(chamadaDoAjudante([EXE, AGENTE])).toEqual({ pid: null })
    expect(chamadaDoAjudante([EXE, AGENTE, 'abc'])).toEqual({ pid: null })
    expect(chamadaDoAjudante([EXE, AGENTE, '-3'])).toEqual({ pid: null })
  })

  it('abertura normal, smoke ou prova nao e o ajudante', () => {
    expect(chamadaDoAjudante([EXE])).toBeNull()
    expect(chamadaDoAjudante([EXE, '--smoke'])).toBeNull()
    expect(chamadaDoAjudante([EXE, '--force-run'])).toBeNull()
    expect(chamadaDoAjudante([EXE, 'C:\\pasta\\conpty_console_list_agent_falso'])).toBeNull()
  })
})

describe('atenderAjudantePty', () => {
  it('abertura normal: nao mexe e o app segue', () => {
    const sair = vi.fn()
    expect(atenderAjudantePty([EXE], sair)).toBe(false)
    expect(sair).not.toHaveBeenCalled()
  })

  it('ajudante sem pid: sai na hora, sem abrir o app', () => {
    const sair = vi.fn()
    expect(atenderAjudantePty([EXE, AGENTE], sair)).toBe(true)
    expect(sair).toHaveBeenCalledWith(0)
  })
})
