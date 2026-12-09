// Fixar ou soltar a gaveta muda onde a lousa comeca na janela (estilos/lousa.css). Aqui a vista anda pelo mesmo tanto
// (F8c), e os quadros ficam no mesmo ponto da tela em vez de pular. Quem avisa e o ResizeObserver: a largura da
// lousa muda junto, e so entao a esquerda dela e comparada com a de antes.
import type { ReactFlowInstance, Viewport } from '@xyflow/react'
import { useEffect, type RefObject } from 'react'
import type { NoLousa } from './nos'
import { vistaDepoisDeMudarEsquerda } from './vistaLivre'

export function useCompensarEsquerda(
  instancia: RefObject<ReactFlowInstance<NoLousa> | null>,
  area: RefObject<HTMLDivElement | null>,
  aoMoverVista: (viewport: Viewport) => void,
): void {
  useEffect(() => {
    const el = area.current
    if (!el) return
    let esquerda = el.getBoundingClientRect().left
    const observador = new ResizeObserver(() => {
      const nova = el.getBoundingClientRect().left
      const antes = esquerda
      esquerda = nova
      const flow = instancia.current
      if (!flow || nova === antes) return
      const vista = vistaDepoisDeMudarEsquerda(flow.getViewport(), antes, nova)
      void flow.setViewport(vista)
      aoMoverVista(vista)
    })
    observador.observe(el)
    return () => observador.disconnect()
  }, [instancia, area, aoMoverVista])
}
