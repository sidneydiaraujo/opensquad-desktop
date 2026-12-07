import { describe, expect, it } from 'vitest'
import { templatePorId } from '../../../../shared/templates'
import { agentesDosAlvos, fraseDoEnvio, linhaBlocos, linhaPara, PEDIR_AGENTE, perguntasDaSelecao, SEM_AGENTE } from './mandarAgente'

const QUADROS = [
  { id: 'q1', tipo: 'agente' as const, titulo: 'Claude 2' },
  { id: 'q2', tipo: 'agente' as const, titulo: 'Codex 1' },
  { id: 'q3', tipo: 'terminal' as const, titulo: 'Terminal 1' },
  { id: 'q4', tipo: 'agente' as const, titulo: '  ' },
]

describe('agentesDosAlvos', () => {
  it('so agentes, na ordem dos alvos, sem repetir; quadro sumido fica fora', () => {
    expect(agentesDosAlvos(['q2', 'q3', 'q1', 'q2', 'q_nao'], QUADROS)).toEqual([
      { id: 'q2', nome: 'Codex 1' },
      { id: 'q1', nome: 'Claude 2' },
    ])
  })

  it('titulo vazio vira "Agente"', () => {
    expect(agentesDosAlvos(['q4'], QUADROS)).toEqual([{ id: 'q4', nome: 'Agente' }])
  })
})

describe('linhas do popover', () => {
  it('Para: os nomes; sem agente, o pedido para clicar num', () => {
    expect(linhaPara([{ id: 'q1', nome: 'Claude 2' }, { id: 'q2', nome: 'Codex 1' }])).toBe('Para: Claude 2, Codex 1')
    expect(linhaPara([])).toBe(SEM_AGENTE)
  })

  it('a partir de N blocos', () => {
    expect(linhaBlocos(1)).toBe('A partir de 1 bloco')
    expect(linhaBlocos(3)).toBe('A partir de 3 blocos')
  })
})

describe('fraseDoEnvio', () => {
  const alvos = agentesDosAlvos(['q1', 'q2'], QUADROS)

  it('um ou dois: os nomes', () => {
    expect(fraseDoEnvio({ enviados: ['q1'], aviso: null }, alvos)).toBe('Enviado para Claude 2')
    expect(fraseDoEnvio({ enviados: ['q1', 'q2'], aviso: null }, alvos)).toBe('Enviado para Claude 2, Codex 1')
  })

  it('mais de tres: por extenso', () => {
    const muitos = ['a', 'b', 'c', 'd'].map((id) => ({ id, nome: id }))
    expect(fraseDoEnvio({ enviados: ['a', 'b', 'c', 'd'], aviso: null }, muitos)).toBe('Enviado para 4 quadros')
  })

  it('parte recebeu: diz quem e o aviso de quem ficou fora', () => {
    expect(fraseDoEnvio({ enviados: ['q1'], aviso: 'O agente Codex está fechado.' }, alvos)).toBe(
      'Enviado para Claude 2. O agente Codex está fechado.',
    )
  })

  it('ninguem recebeu: so o aviso (ou o pedido de agente)', () => {
    expect(fraseDoEnvio({ enviados: [], aviso: 'Selecione um bloco.' }, alvos)).toBe('Selecione um bloco.')
    expect(fraseDoEnvio({ enviados: [], aviso: null }, alvos)).toBe(PEDIR_AGENTE)
  })
})

describe('perguntasDaSelecao', () => {
  const doTemplate = (templateId: string) => ({ origem: { de: 'template' as const, templateId } })
  const doUsuario = { origem: { de: 'usuario' as const } }
  const doAgente = { origem: { de: 'agente' as const, quadroId: 'q1', lote: 'l1' } }

  it('todos do mesmo template: as 2 perguntas dele, mesmo com blocos do usuario e do agente no meio', () => {
    const kanban = templatePorId('kanban')!.perguntas
    expect(kanban).toHaveLength(2)
    expect(perguntasDaSelecao([doTemplate('kanban'), doTemplate('kanban')])).toEqual(kanban)
    expect(perguntasDaSelecao([doUsuario, doTemplate('kanban'), doAgente])).toEqual(kanban)
  })

  it('dois templates, nenhum template ou template que nao existe mais: nada', () => {
    expect(perguntasDaSelecao([doTemplate('kanban'), doTemplate('retro')])).toEqual([])
    expect(perguntasDaSelecao([doUsuario, doAgente])).toEqual([])
    expect(perguntasDaSelecao([])).toEqual([])
    expect(perguntasDaSelecao([doTemplate('sumiu')])).toEqual([])
  })
})
