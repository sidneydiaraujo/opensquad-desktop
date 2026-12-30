// O gesto do conector (T39.4): puxar de uma bolinha do bloco ou do handle "conector" do quadro e soltar.
// Quem decide o que acontece e o `fimDoConector` (puro); aqui so se le o ponteiro e se manda ao main.
import type { OnConnectEnd, OnConnectStart, ReactFlowInstance } from '@xyflow/react'
import { useCallback, useMemo, useRef, type RefObject } from 'react'
import { novoIdBloco, type Ponta } from '../../../../shared/blocos'
import type { Posicao } from '../../../../shared/model'
import { fimDoConector } from '../despachoLinha'
import type { NoLousa } from '../nos'
import { acenderAlvo, motivoDoNao, noSobPonteiro } from './alvoDaSeta'
import { conectorPadrao } from '../../../../shared/blocos/conector'
import { pontaSolta } from '../esquema/janelas'
import type { Ligar } from '../esquema/ligar'
import type { Enviar } from './useDesfazer'

interface Deps {
  instancia: RefObject<ReactFlowInstance<NoLousa> | null>
  enviar: Enviar
  avisar(texto: string): void
  /** Cria a seta, ou pergunta quando ja existe uma ali (Fatia 53). */
  ligar: Ligar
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

export function useGestoConector({ instancia, enviar, avisar, ligar }: Deps): GestoConector {
  const inicio = useRef<{ ponto: Posicao; de: Ponta } | null>(null)
  // o destino acende enquanto o mouse passa por cima (Fatia 49)
  const seguir = useCallback((e: PointerEvent) => {
    const de = inicio.current?.de
    const sob = de ? noSobPonteiro({ x: e.clientX, y: e.clientY }) : null
    acenderAlvo(de && sob && sob !== 'fora' && !motivoDoNao(de, sob) ? sob.id : null)
  }, [])

  const onConnectStart = useCallback<OnConnectStart>(
    (evento, { nodeId }) => {
      const no = nodeId ? instancia.current?.getNode(nodeId) : undefined
      const de = no ? pontaDoTipo(no.type, no.id) : null
      inicio.current = de ? { ponto: pontoDo(evento), de } : null
      if (de) window.addEventListener('pointermove', seguir)
    },
    [instancia, seguir],
  )

  const onConnectEnd = useCallback<OnConnectEnd>(
    (evento) => {
      window.removeEventListener('pointermove', seguir)
      acenderAlvo(null)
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
      if (fim.faz === 'soltar') {
        const conector = conectorPadrao(novoIdBloco(), comeco.de, { tipo: 'livre', x: Math.round(fim.ponto.x), y: Math.round(fim.ponto.y) })
        void enviar([{ op: 'ligar', conector }]).then((r) => r && r.inversas.length > 0 && pontaSolta.por({ conectorId: conector.id, ...ponto }))
        return
      }
      if (fim.faz === 'ligar') ligar(comeco.de, fim.para)
    },
    [instancia, enviar, avisar, ligar, seguir],
  )

  return useMemo(() => ({ onConnectStart, onConnectEnd }), [onConnectStart, onConnectEnd])
}
