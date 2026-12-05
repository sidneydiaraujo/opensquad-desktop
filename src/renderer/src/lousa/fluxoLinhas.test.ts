import type { Connection, Edge, FinalConnectionState } from '@xyflow/react'
import { describe, expect, it, vi } from 'vitest'
import { fluxoLinhas, type FluxoConector, type FluxoTime } from './fluxoLinhas'
import { BOLINHA_ENTRADA, BOLINHA_SAIDA } from './linhas'

const tipos: Record<string, string> = { t1: 'quadro', t2: 'quadro', b1: 'bloco' }

function montar(valido = true) {
  const time: FluxoTime = {
    onConnect: vi.fn(),
    onConnectStart: vi.fn(),
    onConnectEnd: vi.fn(),
    onEdgeClick: vi.fn(),
    isValidConnection: vi.fn(() => valido),
    connectOnClick: false,
  }
  const conector: FluxoConector = {
    onConnectStart: vi.fn(),
    onConnectEnd: vi.fn(),
    onEdgeClick: vi.fn(),
    onEdgeDoubleClick: vi.fn(),
    onEdgesChange: vi.fn(),
  }
  return { time, conector, fluxo: fluxoLinhas(time, conector, (id) => tipos[id]) }
}

const evento = {} as MouseEvent
const ligacao = (source: string, sourceHandle: string | null): Connection => ({ source, sourceHandle, target: 't2', targetHandle: null })
const fim = (tipo: string, handle: string): FinalConnectionState =>
  ({ fromNode: { type: tipo }, fromHandle: { id: handle } }) as unknown as FinalConnectionState

describe('fluxoLinhas', () => {
  it('comecar pela bolinha de saida do agente vai ao time; do bloco e do handle do quadro, ao conector', () => {
    const { time, conector, fluxo } = montar()
    fluxo.onConnectStart(evento, { nodeId: 't1', handleId: BOLINHA_SAIDA, handleType: 'source' })
    expect(time.onConnectStart).toHaveBeenCalledTimes(1)
    fluxo.onConnectStart(evento, { nodeId: 'b1', handleId: 'conector-direita', handleType: 'source' })
    fluxo.onConnectStart(evento, { nodeId: 't1', handleId: 'conector', handleType: 'source' })
    expect(conector.onConnectStart).toHaveBeenCalledTimes(2)
    expect(time.onConnectStart).toHaveBeenCalledTimes(1)
  })
  it('soltar segue o dono da origem', () => {
    const { time, conector, fluxo } = montar()
    fluxo.onConnectEnd(evento, fim('quadro', BOLINHA_SAIDA))
    fluxo.onConnectEnd(evento, fim('quadro', BOLINHA_ENTRADA))
    fluxo.onConnectEnd(evento, fim('bloco', 'conector-cima'))
    expect(time.onConnectEnd).toHaveBeenCalledTimes(2)
    expect(conector.onConnectEnd).toHaveBeenCalledTimes(1)
  })
  it('onConnect so liga o time; o conector nunca liga por ele', () => {
    const { time, fluxo } = montar()
    fluxo.onConnect(ligacao('b1', 'conector-direita'))
    fluxo.onConnect(ligacao('t1', 'conector'))
    expect(time.onConnect).not.toHaveBeenCalled()
    fluxo.onConnect(ligacao('t1', BOLINHA_SAIDA))
    expect(time.onConnect).toHaveBeenCalledTimes(1)
  })
  it('linha de conector nunca e valida (nao gruda em handle); a do time pergunta ao time', () => {
    const { time, fluxo } = montar(true)
    expect(fluxo.isValidConnection(ligacao('b1', 'conector-baixo'))).toBe(false)
    expect(fluxo.isValidConnection(ligacao('t1', 'conector'))).toBe(false)
    expect(time.isValidConnection).not.toHaveBeenCalled()
    expect(fluxo.isValidConnection(ligacao('t1', BOLINHA_SAIDA))).toBe(true)
    expect(montar(false).fluxo.isValidConnection(ligacao('t1', BOLINHA_SAIDA))).toBe(false)
  })
  it('clique na linha abre o menu do dono dela: time ao time, conector ao conector', () => {
    const { time, conector, fluxo } = montar()
    const clique = {} as React.MouseEvent
    fluxo.onEdgeClick(clique, { id: 'c1', type: 'conector', source: 'b1', target: 't1' } as Edge)
    expect(time.onEdgeClick).not.toHaveBeenCalled()
    expect(conector.onEdgeClick).toHaveBeenCalledTimes(1)
    fluxo.onEdgeClick(clique, { id: 'l1', type: 'time', source: 't1', target: 't2' } as Edge)
    expect(time.onEdgeClick).toHaveBeenCalledTimes(1)
    expect(conector.onEdgeClick).toHaveBeenCalledTimes(1)
  })
  it('duplo clique e selecao das linhas vao ao conector', () => {
    const { conector, fluxo } = montar()
    expect(fluxo.onEdgeDoubleClick).toBe(conector.onEdgeDoubleClick)
    expect(fluxo.onEdgesChange).toBe(conector.onEdgesChange)
  })
})
