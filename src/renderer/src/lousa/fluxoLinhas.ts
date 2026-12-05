// Um so conjunto de props de linha para o <ReactFlow> (T39.4): a linha do time (useLigacoes) e o gesto do
// conector (useGestoConector) dividem os mesmos eventos. Quem e o dono decide o `donoDaLinha`.
import type { Connection, Edge, OnConnect, OnConnectEnd, OnConnectStart, OnEdgesChange, ReactFlowInstance } from '@xyflow/react'
import { useMemo, type RefObject } from 'react'
import { donoDaLinha } from './despachoLinha'
import type { NoLousa } from './nos'

/** O que o useLigacoes espalha no <ReactFlow> (menos as arestas, que a Lousa junta com as dos conectores). */
export interface FluxoTime {
  onConnect: OnConnect
  onConnectStart: OnConnectStart
  onConnectEnd: OnConnectEnd
  onEdgeClick(evento: React.MouseEvent, aresta: Edge): void
  isValidConnection(c: Connection | Edge): boolean
  connectOnClick: boolean
}

/** Do conector: o gesto de desenhar (T39.4), o menu da linha e a selecao dela (T39.5). */
export interface FluxoConector {
  onConnectStart: OnConnectStart
  onConnectEnd: OnConnectEnd
  onEdgeClick(evento: React.MouseEvent, aresta: Edge): void
  onEdgeDoubleClick(evento: React.MouseEvent, aresta: Edge): void
  onEdgesChange: OnEdgesChange
}

/** As props de linha que a Lousa espalha no <ReactFlow>. */
export type FluxoLinhas = FluxoTime & Pick<FluxoConector, 'onEdgeDoubleClick' | 'onEdgesChange'>

/** Junta os dois. `tipoDoNo`: tipo do no do React Flow pelo id ('quadro', 'bloco' ou undefined). */
export function fluxoLinhas(time: FluxoTime, conector: FluxoConector, tipoDoNo: (id: string) => string | undefined): FluxoLinhas {
  const dono = (noId: string | null | undefined, handleId: string | null | undefined) =>
    donoDaLinha(noId ? tipoDoNo(noId) : undefined, handleId)
  return {
    connectOnClick: time.connectOnClick,
    onConnectStart: (evento, params) =>
      dono(params.nodeId, params.handleId) === 'time' ? time.onConnectStart(evento, params) : conector.onConnectStart(evento, params),
    onConnectEnd: (evento, estado) =>
      donoDaLinha(estado.fromNode?.type, estado.fromHandle?.id) === 'time'
        ? time.onConnectEnd(evento, estado)
        : conector.onConnectEnd(evento, estado),
    // o conector nao gruda em handle nenhum: quem decide a ponta e o onConnectEnd, pela geometria
    onConnect: (c) => {
      if (dono(c.source, c.sourceHandle) === 'time') time.onConnect(c)
    },
    isValidConnection: (c) => dono(c.source, c.sourceHandle) === 'time' && time.isValidConnection(c),
    // cada um abre o menu da sua linha
    onEdgeClick: (evento, aresta) => {
      if (aresta.type === 'time') time.onEdgeClick(evento, aresta)
      else if (aresta.type === 'conector') conector.onEdgeClick(evento, aresta)
    },
    // so o conector tem duplo clique (abre o rotulo) e selecao (o Delete apaga a linha)
    onEdgeDoubleClick: conector.onEdgeDoubleClick,
    onEdgesChange: conector.onEdgesChange,
  }
}

/**
 * Para a Lousa: as props de linha (estaveis entre renderizacoes, o `time.flow` e um objeto novo a cada render
 * mas as funcoes dentro dele nao) e as arestas juntas, as do time e as dos conectores.
 */
export function useLinhasDaLousa(
  time: FluxoTime & { edges: Edge[] },
  blocos: { gesto: FluxoConector; conectores: Edge[] },
  instancia: RefObject<ReactFlowInstance<NoLousa> | null>,
): { linhas: FluxoLinhas; arestas: Edge[] } {
  const { onConnect, onConnectStart, onConnectEnd, onEdgeClick, isValidConnection, connectOnClick, edges } = time
  const { gesto, conectores } = blocos
  const linhas = useMemo(
    () =>
      fluxoLinhas({ onConnect, onConnectStart, onConnectEnd, onEdgeClick, isValidConnection, connectOnClick }, gesto, (id) =>
        instancia.current?.getNode(id)?.type,
      ),
    [onConnect, onConnectStart, onConnectEnd, onEdgeClick, isValidConnection, connectOnClick, gesto, instancia],
  )
  const arestas = useMemo(() => [...edges, ...conectores], [edges, conectores])
  return { linhas, arestas }
}
