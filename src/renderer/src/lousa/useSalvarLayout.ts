import type { Node, NodeChange, Viewport } from '@xyflow/react'
import { useCallback, useEffect, useRef } from 'react'
import type { LayoutLousa } from '../../../shared/ipc'
import { EVENTO_VISTA_PAROU } from '../componentes/nitidez'
import { caixaDoNo } from './nos'

const ESPERA_SALVAR_MS = 500

function layoutDosNos(nos: Node[], viewport: Viewport): LayoutLousa {
  // bloco tem o proprio arquivo (blocos.json); nota ainda vive no estado.json ate a F2
  return { quadros: nos.filter((no) => no.type !== 'bloco').map((no) => ({ id: no.id, caixa: caixaDoNo(no) })), viewport }
}

interface Opcoes<N extends Node> {
  nos: N[]
  aoMudarNos(mudancas: NodeChange<N>[]): void
  viewportInicial: Viewport | undefined
  aoFalhar(erro: unknown): void
}

/**
 * Guarda posicao, tamanho e zoom (T3.5): depois de soltar ou redimensionar um
 * no, ou de mover a vista, espera 500 ms e manda tudo de uma vez ao main.
 */
export function useSalvarLayout<N extends Node>({ nos, aoMudarNos, viewportInicial, aoFalhar }: Opcoes<N>): {
  aoMudar(mudancas: NodeChange<N>[]): void
  aoMoverVista(viewport: Viewport): void
} {
  const nosAtuais = useRef<Node[]>([])
  const viewportAtual = useRef<Viewport | null>(null)
  const relogio = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    nosAtuais.current = nos
  }, [nos])
  useEffect(() => {
    if (viewportInicial && !viewportAtual.current) viewportAtual.current = viewportInicial
  }, [viewportInicial])
  useEffect(() => () => clearTimeout(relogio.current), [])

  const agendar = useCallback(() => {
    clearTimeout(relogio.current)
    relogio.current = setTimeout(() => {
      const viewport = viewportAtual.current
      if (!viewport) return
      window.lousa.lousa.salvarLayout(layoutDosNos(nosAtuais.current, viewport)).catch(aoFalhar)
    }, ESPERA_SALVAR_MS)
  }, [aoFalhar])

  const aoMudar = useCallback(
    (mudancas: NodeChange<N>[]) => {
      aoMudarNos(mudancas)
      const terminou = mudancas.some(
        (m) => (m.type === 'position' && m.dragging === false) || (m.type === 'dimensions' && m.resizing === false),
      )
      if (terminou) agendar()
    },
    [aoMudarNos, agendar],
  )

  const aoMoverVista = useCallback(
    (viewport: Viewport) => {
      viewportAtual.current = viewport
      agendar()
      // cada terminal encosta o desenho no pixel inteiro de novo (A1, componentes/nitidez.ts)
      window.dispatchEvent(new Event(EVENTO_VISTA_PAROU))
    },
    [agendar],
  )

  return { aoMudar, aoMoverVista }
}
