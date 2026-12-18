import { describe, expect, it } from 'vitest'
import { lerLinhaCodex } from './eventos'

const evento = (payload: object): string => JSON.stringify({ timestamp: 'x', type: 'event_msg', payload })

describe('lerLinhaCodex', () => {
  it('session_meta da o id e a pasta, sem os ids da conta', () => {
    const linha = JSON.stringify({ type: 'session_meta', payload: { id: 'abc', cwd: 'C:\\p', creator_user_id: 'u', base_instructions: 'x' } })
    expect(lerLinhaCodex(linha)).toEqual({ sessao: { id: 'abc', cwd: 'C:\\p' } })
  })

  it('session_meta de subagente (o revisor) nao e conversa do quadro: so diz quem chamou', () => {
    const fonte = { subagent: { other: 'guardian' } }
    const linha = JSON.stringify({ type: 'session_meta', payload: { id: 'r', cwd: 'C:\\p', parent_thread_id: 'abc', source: fonte } })
    expect(lerLinhaCodex(linha)).toEqual({ subagente: { pai: 'abc' } })
    const semPai = JSON.stringify({ type: 'session_meta', payload: { id: 'r', cwd: 'C:\\p', source: fonte } })
    expect(lerLinhaCodex(semPai)).toEqual({ subagente: { pai: null } })
    const cli = JSON.stringify({ type: 'session_meta', payload: { id: 'abc', cwd: 'C:\\p', source: 'cli' } })
    expect(lerLinhaCodex(cli)).toEqual({ sessao: { id: 'abc', cwd: 'C:\\p' } })
  })

  it('inicio, fim e interrupcao do turno viram trabalhando, terminou e parado', () => {
    expect(lerLinhaCodex(evento({ type: 'task_started' }))).toEqual({ estado: { aviso: { estado: 'trabalhando' } } })
    expect(lerLinhaCodex(evento({ type: 'task_complete', last_agent_message: 'Pronto.\n\nFeito' }))).toEqual({
      estado: { aviso: { estado: 'terminou', mensagem: 'Pronto. Feito' } },
    })
    expect(lerLinhaCodex(evento({ type: 'task_complete', last_agent_message: null }))).toEqual({ estado: { aviso: { estado: 'terminou' } } })
    expect(lerLinhaCodex(evento({ type: 'turn_aborted', reason: 'interrupted' }))).toEqual({ estado: { aviso: { estado: 'parado' } } })
  })

  it('a mensagem do fim fica com no maximo 200 caracteres', () => {
    const lido = lerLinhaCodex(evento({ type: 'task_complete', last_agent_message: 'a'.repeat(500) }))
    expect(lido.estado?.aviso.mensagem).toHaveLength(200)
  })

  it('token_count da o contexto e os limites do plano pela janela', () => {
    const linha = evento({
      type: 'token_count',
      info: { last_token_usage: { input_tokens: 51_680 }, model_context_window: 258_400 },
      rate_limits: {
        primary: { used_percent: 14, window_minutes: 300, resets_at: 1_797_371_852 },
        secondary: { used_percent: 2.4, window_minutes: 10080, resets_at: 1_797_958_652 },
        plan_type: 'plus',
      },
    })
    expect(lerLinhaCodex(linha)).toEqual({
      painel: {
        contexto: { usado: 20, tamanho: 258_400, tokens: 51_680 },
        limites: { cincoHoras: { usado: 14, zeraEm: 1_797_371_852_000 }, semana: { usado: 2, zeraEm: 1_797_958_652_000 } },
      },
    })
  })

  it('limites com as janelas trocadas ainda caem no lugar certo', () => {
    const linha = evento({
      type: 'token_count',
      info: null,
      rate_limits: { primary: { used_percent: 5, window_minutes: 10080 }, secondary: { used_percent: 50, window_minutes: 300 } },
    })
    expect(lerLinhaCodex(linha).painel?.limites).toEqual({ cincoHoras: { usado: 50, zeraEm: null }, semana: { usado: 5, zeraEm: null } })
  })

  it('token_count sem nada util nao muda o painel', () => {
    expect(lerLinhaCodex(evento({ type: 'token_count', info: null, rate_limits: null }))).toEqual({})
  })

  it('modelo e esforco vem das configuracoes da conversa e do contexto do turno', () => {
    const ajustes = evento({
      type: 'thread_settings_applied',
      thread_settings: { model: 'gpt-x', collaboration_mode: { settings: { model: 'gpt-x', reasoning_effort: 'high' } } },
    })
    expect(lerLinhaCodex(ajustes)).toEqual({ painel: { modelo: { id: 'gpt-x', nome: 'gpt-x' }, esforco: 'high' } })
    const turno = JSON.stringify({ type: 'turn_context', payload: { model: 'gpt-y', effort: 'ultra' } })
    // o Codex tem 'ultra'; um nivel que nenhum dos dois conhece fica sem selo
    expect(lerLinhaCodex(turno)).toEqual({ painel: { modelo: { id: 'gpt-y', nome: 'gpt-y' }, esforco: 'ultra' } })
    const estranho = JSON.stringify({ type: 'turn_context', payload: { model: 'gpt-y', effort: 'mega' } })
    expect(lerLinhaCodex(estranho)).toEqual({ painel: { modelo: { id: 'gpt-y', nome: 'gpt-y' }, esforco: null } })
  })

  it('linha quebrada, desconhecida ou mensagem da conversa -> nada', () => {
    expect(lerLinhaCodex('{"type":"event_msg","pay')).toEqual({})
    expect(lerLinhaCodex('')).toEqual({})
    expect(lerLinhaCodex(evento({ type: 'item_completed' }))).toEqual({})
    expect(lerLinhaCodex(JSON.stringify({ type: 'response_item', payload: { type: 'message' } }))).toEqual({})
  })
})
