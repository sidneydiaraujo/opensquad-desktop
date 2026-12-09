import { describe, expect, it } from 'vitest'
import { partesDoRodape, PRONTAS_NO_RODAPE, RESPOSTAS_DA_PERMISSAO, type EntradaRodape } from './partesDoRodape'

const base: EntradaRodape = {
  tipo: 'agente',
  provedor: 'claude',
  encerrado: false,
  dormindo: false,
  aviso: undefined,
  mensagens: ['Continue', 'Rode os testes', 'Faça o commit'],
}

describe('partesDoRodape', () => {
  it('agente aberto: as prontas mais recentes, no maximo duas', () => {
    expect(partesDoRodape(base)).toEqual({ respostas: [], prontas: ['Continue', 'Rode os testes'] })
    expect(PRONTAS_NO_RODAPE).toBe(2)
    expect(partesDoRodape({ ...base, mensagens: [] })).toEqual({ respostas: [], prontas: [] })
    expect(partesDoRodape({ ...base, aviso: { estado: 'terminou' } })?.prontas).toHaveLength(2)
  })

  it('pedido de permissao do Claude: "1. Sim" manda 1 e "3. Não" manda 3, sem as prontas', () => {
    const partes = partesDoRodape({ ...base, aviso: { estado: 'esperando', motivo: 'permissao' } })
    expect(partes).toEqual({ respostas: RESPOSTAS_DA_PERMISSAO, prontas: [] })
    expect(RESPOSTAS_DA_PERMISSAO).toEqual([
      { rotulo: '1. Sim', teclas: '1' },
      { rotulo: '3. Não', teclas: '3' },
    ])
  })

  it('espera com opcoes que o app nao conhece (pergunta, login, Codex): so o campo', () => {
    expect(partesDoRodape({ ...base, aviso: { estado: 'esperando', motivo: 'pergunta' } })).toEqual({ respostas: [], prontas: [] })
    expect(partesDoRodape({ ...base, aviso: { estado: 'esperando', motivo: 'login' } })).toEqual({ respostas: [], prontas: [] })
    expect(partesDoRodape({ ...base, provedor: 'codex', aviso: { estado: 'esperando', motivo: 'permissao' } })).toEqual({ respostas: [], prontas: [] })
  })

  it('dormindo: so o campo; a pergunta pendente some e volta ao acordar', () => {
    const esperando = { estado: 'esperando' as const, motivo: 'permissao' as const }
    expect(partesDoRodape({ ...base, dormindo: true, aviso: esperando })).toEqual({ respostas: [], prontas: [] })
    expect(partesDoRodape({ ...base, dormindo: false, aviso: esperando })?.respostas).toEqual(RESPOSTAS_DA_PERMISSAO)
  })

  it('sem rodape: terminal comum e terminal encerrado', () => {
    expect(partesDoRodape({ ...base, tipo: 'terminal' })).toBeNull()
    expect(partesDoRodape({ ...base, encerrado: true })).toBeNull()
    expect(partesDoRodape({ ...base, encerrado: true, dormindo: true })).toBeNull()
  })
})
