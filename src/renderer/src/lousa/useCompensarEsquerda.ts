// Fixar ou soltar a gaveta muda onde a lousa comeca na janela (estilos/lousa.css). Aqui a vista anda pelo mesmo tanto
// (F8c), e os quadros ficam no mesmo ponto da tela em vez de pular.
// Dois avisos, porque um so falhava de vez em quando: o ResizeObserver (a largura da lousa muda junto) so roda quando o
// Chromium desenha, e numa janela escondida ou coberta ele pode nao rodar; as marcas do <html> (data-gaveta-fixa,
// data-gaveta e data-leitor-fixo, esta do leitor fixo de T44.3; o MutationObserver roda sempre) cobrem esse caso. A
// esquerda de antes e o aviso ficam em ref, para um render no meio nao refazer o observador e reler a esquerda ja mudada.
import type { ReactFlowInstance, Viewport } from '@xyflow/react'
import { useEffect, useRef, type RefObject } from 'react'
import type { NoLousa } from './nos'
import { vistaDepoisDeMudarEsquerda } from './vistaLivre'

export function useCompensarEsquerda(
  instancia: RefObject<ReactFlowInstance<NoLousa> | null>,
  area: RefObject<HTMLDivElement | null>,
  aoMoverVista: (viewport: Viewport) => void,
): void {
  const avisar = useRef(aoMoverVista)
  avisar.current = aoMoverVista
  const esquerda = useRef<number | null>(null)

  useEffect(() => {
    const el = area.current
    if (!el) return
    if (esquerda.current === null) esquerda.current = el.getBoundingClientRect().left
    const conferir = (): void => {
      const nova = el.getBoundingClientRect().left
      const antes = esquerda.current ?? nova
      esquerda.current = nova
      const flow = instancia.current
      if (!flow || nova === antes) return
      const vista = vistaDepoisDeMudarEsquerda(flow.getViewport(), antes, nova)
      void flow.setViewport(vista)
      avisar.current(vista)
    }
    const tamanho = new ResizeObserver(conferir)
    tamanho.observe(el)
    const marca = new MutationObserver(conferir)
    marca.observe(document.documentElement, { attributes: true, attributeFilter: ['data-gaveta-fixa', 'data-gaveta', 'data-leitor-fixo'] })
    return () => {
      tamanho.disconnect()
      marca.disconnect()
    }
  }, [instancia, area])
}
