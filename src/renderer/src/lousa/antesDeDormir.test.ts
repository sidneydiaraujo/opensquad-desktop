import { describe, expect, it } from 'vitest'
import { perguntaAntesDeDormir } from './antesDeDormir'

describe('perguntaAntesDeDormir (D112)', () => {
  it('agente parado, pronto, com erro ou sem estado: dorme sem perguntar', () => {
    expect(perguntaAntesDeDormir('agente', undefined)).toBeNull()
    for (const estado of ['terminou', 'parado', 'erro'] as const) expect(perguntaAntesDeDormir('agente', { estado })).toBeNull()
  })
  it('no meio de uma tarefa ou com pergunta aberta: diz o que se perde', () => {
    expect(perguntaAntesDeDormir('agente', { estado: 'trabalhando' })).toContain('no meio de uma tarefa')
    expect(perguntaAntesDeDormir('agente', { estado: 'esperando', motivo: 'permissao' })).toContain('a pergunta se perde')
  })
  it('terminal comum sempre pergunta: o app nao sabe o que roda nele', () => {
    expect(perguntaAntesDeDormir('terminal', undefined)).toContain('volta vazio')
    expect(perguntaAntesDeDormir('terminal', { estado: 'terminou' })).not.toBeNull()
  })
})
