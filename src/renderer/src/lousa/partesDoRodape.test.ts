import { describe, expect, it } from 'vitest'
import { partesDoRodape, PRONTAS_NO_RODAPE, RESPOSTAS_DA_PERMISSAO, type EntradaRodape } from './partesDoRodape'

const base: EntradaRodape = {
  tipo: 'agente',
  provedor: 'claude',
  semTerminal: false,
  aviso: undefined,
  mensagens: ['Continue', 'Rode os testes', 'Faça o commit', 'Resuma'],
}
const tres = ['Continue', 'Rode os testes', 'Faça o commit']

describe('partesDoRodape', () => {
  it('agente aberto, parado ou trabalhando: as tres prontas mais recentes', () => {
    expect(PRONTAS_NO_RODAPE).toBe(3)
    expect(partesDoRodape(base)).toEqual({ respostas: [], prontas: tres, desligadas: false })
    for (const estado of ['terminou', 'trabalhando', 'parado'] as const) expect(partesDoRodape({ ...base, aviso: { estado } })?.desligadas).toBe(false)
  })

  it('pedido de permissao do Claude: "1. Sim" manda 1 e "3. Não" manda 3, sem as prontas, mesmo sem nenhuma guardada', () => {
    const aviso = { estado: 'esperando' as const, motivo: 'permissao' as const }
    for (const mensagens of [base.mensagens, []]) {
      expect(partesDoRodape({ ...base, mensagens, aviso })).toEqual({ respostas: RESPOSTAS_DA_PERMISSAO, prontas: [], desligadas: false })
    }
    expect(RESPOSTAS_DA_PERMISSAO).toEqual([
      { rotulo: '1. Sim', teclas: '1' },
      { rotulo: '3. Não', teclas: '3' },
    ])
  })

  it('espera com opcoes que o app nao conhece (pergunta, login, Codex): as prontas ficam no lugar, apagadas', () => {
    const apagadas = { respostas: [], prontas: tres, desligadas: true }
    expect(partesDoRodape({ ...base, aviso: { estado: 'esperando', motivo: 'pergunta' } })).toEqual(apagadas)
    expect(partesDoRodape({ ...base, aviso: { estado: 'esperando', motivo: 'login' } })).toEqual(apagadas)
    expect(partesDoRodape({ ...base, provedor: 'codex', aviso: { estado: 'esperando', motivo: 'permissao' } })).toEqual(apagadas)
  })

  it('sem rodape: terminal comum, encerrado ou dormindo, e agente sem mensagem guardada', () => {
    expect(partesDoRodape({ ...base, tipo: 'terminal' })).toBeNull()
    expect(partesDoRodape({ ...base, semTerminal: true, aviso: { estado: 'esperando', motivo: 'permissao' } })).toBeNull()
    expect(partesDoRodape({ ...base, mensagens: [] })).toBeNull()
  })
})
