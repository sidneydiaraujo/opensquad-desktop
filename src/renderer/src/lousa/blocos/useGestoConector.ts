// O gesto do conector (T39.4): puxar de uma bolinha do bloco ou do handle "conector" do quadro e soltar.
// Quem decide o que acontece e o `fimDoConector` (puro); aqui so se le o ponteiro e se manda ao main.
import type { OnConnectEnd, OnConnectStart, ReactFlowInstance } from '@xyflow/react'
import { useCallback, useMemo, useRef, type RefObject } from 'react'
import { novoIdBloco, type DocumentoBlocos, type Ponta } from '../../../../shared/blocos'
import type { Posicao } from '../../../../shared/model'
import { fimDoConector } from '../despachoLinha'
import type { NoLousa } from '../nos'
import { marcarRecemCriado } from './recemCriados'
import { conectorPadrao, jaLigados } from '../../../../shared/blocos/conector'
import { opsStickyLigado, TEXTO_JA_LIGADOS } from './novoConector'
import type { Enviar } from './useDesfazer'

interface Deps {
  instancia: RefObject<ReactFlowInstance<NoLousa> | null>
  docRef: RefObject<DocumentoBlocos>
  enviar: Enviar
  avisar(texto: string): void
}

export interface GestoConector {
  onConnectStart: OnConnectStart
  onConnectEnd: OnConnectEnd
}

const pontoDo = (e: MouseEvent | TouchEvent): Posicao => {
  const p = 'changedTouches' in e ? e.changedTouches[0] : e
  return { x: p?.clientX ?? 0, y: p?.clientY ?? 0 }
}

const pontaDoTipo = (tipo: string | undefined, id: string): Ponta | null =>
  tipo === 'bloco' || tipo === 'quadro' ? { tipo, id } : null

type Sob = { id: string; tipo: 'bloco' | 'quadro' } | null | 'fora'

/** O no debaixo do ponteiro; 'fora' quando o ponteiro esta num painel (controles, minimapa, barra) ou fora da lousa. */
function noSobPonteiro(ponto: Posicao): Sob {
  const alvo = document.elementFromPoint(ponto.x, ponto.y)
  if (!alvo || !alvo.closest('.react-flow') || alvo.closest('.react-flow__panel')) return 'fora'
  const no = alvo.closest<HTMLElement>('.react-flow__node')
  const id = no?.dataset.id
  if (!no || !id) return null
  if (no.classList.contains('react-flow__node-bloco')) return { id, tipo: 'bloco' }
  if (no.classList.contains('react-flow__node-quadro')) return { id, tipo: 'quadro' }
  return 'fora'
}

export function useGestoConector({ instancia, docRef, enviar, avisar }: Deps): GestoConector {
  const inicio = useRef<{ ponto: Posicao; de: Ponta } | null>(null)

  const onConnectStart = useCallback<OnConnectStart>(
    (evento, { nodeId }) => {
      const no = nodeId ? instancia.current?.getNode(nodeId) : undefined
      const de = no ? pontaDoTipo(no.type, no.id) : null
      inicio.current = de ? { ponto: pontoDo(evento), de } : null
    },
    [instancia],
  )

  const onConnectEnd = useCallback<OnConnectEnd>(
    (evento) => {
      const comeco = inicio.current
      inicio.current = null
      if (!comeco) return
      const ponto = pontoDo(evento)
      const sob = noSobPonteiro(ponto)
      if (sob === 'fora') return
      const arrasto = Math.hypot(ponto.x - comeco.ponto.x, ponto.y - comeco.ponto.y)
      const naLousa = instancia.current?.screenToFlowPosition(ponto) ?? ponto
      const fim = fimDoConector(comeco.de, sob, naLousa, arrasto)
      if (fim.faz === 'avisar') return avisar(fim.texto)
      if (fim.faz === 'sticky') {
        const bloco = novoIdBloco()
        marcarRecemCriado(bloco)
        void enviar(opsStickyLigado(docRef.current, comeco.de, fim.ponto, { bloco, conector: novoIdBloco() }))
        return
      }
      if (fim.faz !== 'ligar') return
      if (jaLigados(docRef.current.conectores, comeco.de, fim.para)) return avisar(TEXTO_JA_LIGADOS)
      void enviar([{ op: 'ligar', conector: conectorPadrao(novoIdBloco(), comeco.de, fim.para) }])
    },
    [instancia, docRef, enviar, avisar],
  )

  return useMemo(() => ({ onConnectStart, onConnectEnd }), [onConnectStart, onConnectEnd])
}
