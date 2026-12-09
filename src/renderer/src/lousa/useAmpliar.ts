// Ampliar um quadro (T8.4, F6a): duplo clique no cabecalho (ou o botao) enquadra o quadro na area da foto
// ampliado.png (a barra vertical a vista, o topo em cima, o zoom embaixo) e a lousa em volta fica atras de um veu;
// de novo no mesmo quadro, ou um clique no veu, volta para a vista de antes. Posicao e tamanho dos quadros nao mudam.
import { getViewportForBounds, type ReactFlowInstance, type Viewport } from '@xyflow/react'
import { createContext, useCallback, useMemo, useRef, useState, type RefObject } from 'react'
import type { NoLousa } from './nos'

const DURACAO_MS = 300

/** "Reduzir movimento" ligado no Windows (e nas provas): a camera vai direto, sem animar. */
const duracao = (): number => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DURACAO_MS)
/** Folga em volta do quadro (fracao da tela) e os limites de zoom da lousa. */
const FOLGA = 0.03
const ZOOM_MENOR = 0.2
const ZOOM_MAIOR = 2
/** "Ir ao quadro" (Ctrl+K, notificacao): mais folga e sem passar de 100%. */
const IR = { folga: 0.2, zoomMaior: 1 }
/** Distancia do quadro ampliado ate a borda da lousa, em px de tela (prototipo `.quadro.ampliado`). */
const MARGEM = { esquerda: 96, topo: 74, direita: 96, baixo: 70 }
/** Com uma gaveta da lateral aberta (F8a, left 64 + 292 de largura), o quadro ampliado comeca depois dela. */
const ESQUERDA_COM_GAVETA = 64 + 292 + 32
/** Abaixo disto a margem comeria o quadro: amplia na lousa inteira, com a folga de antes. */
const TELA_MINIMA = { largura: 640, altura: 420 }

/** Quadro ampliado agora: o QuadroNode dele sobe acima do veu (quadro-moldura.css). */
export const QuadroAmpliado = createContext<string | null>(null)

/**
 * Conta e move na hora. O fitView do React Flow 12 entra numa fila que espera um quadro de
 * animacao; na janela escondida das provas ele as vezes nem rodava (D38).
 */
function enquadrar(
  flow: ReactFlowInstance<NoLousa>,
  tela: DOMRect,
  quadroId: string,
  { folga, zoomMaior }: { folga: number; zoomMaior: number },
): void {
  const limites = flow.getNodesBounds([quadroId])
  const vista = getViewportForBounds(limites, tela.width, tela.height, ZOOM_MENOR, zoomMaior, folga)
  void flow.setViewport(vista, { duration: duracao() })
}

/** Ampliar: o quadro cabe inteiro na area entre as margens, centrado nela (o tamanho salvo nao muda). */
function enquadrarAmpliado(flow: ReactFlowInstance<NoLousa>, tela: DOMRect, quadroId: string): void {
  if (tela.width < TELA_MINIMA.largura || tela.height < TELA_MINIMA.altura) {
    enquadrar(flow, tela, quadroId, { folga: FOLGA, zoomMaior: ZOOM_MAIOR })
    return
  }
  const gavetaAberta = (document.documentElement.dataset.gaveta ?? 'nenhuma') !== 'nenhuma'
  const esquerda = gavetaAberta ? ESQUERDA_COM_GAVETA : MARGEM.esquerda
  const largura = tela.width - esquerda - MARGEM.direita
  const altura = tela.height - MARGEM.topo - MARGEM.baixo
  const vista = getViewportForBounds(flow.getNodesBounds([quadroId]), largura, altura, ZOOM_MENOR, ZOOM_MAIOR, 0)
  void flow.setViewport({ x: vista.x + esquerda, y: vista.y + MARGEM.topo, zoom: vista.zoom }, { duration: duracao() })
}

export interface Ampliacao {
  ampliar(quadroId: string): void
  /** Enquadra o quadro sem zoom acima de 100% (Ctrl+K, notificacao); nao volta no segundo pedido. */
  irPara(quadroId: string): void
  /** Amplia o quadro e fica ampliado (historico da lateral, D48): o segundo pedido nao volta. */
  mostrar(quadroId: string): void
  /** O usuario mexeu na vista: o proximo ⤢ amplia de novo, em vez de voltar a uma vista antiga (D38). */
  esquecer(): void
  /** Clique no veu: volta para a vista de antes de ampliar. */
  voltar(): void
  /** Id do quadro ampliado (com o veu na lousa), ou null. */
  ampliado: string | null
}

export function useAmpliar(
  instancia: RefObject<ReactFlowInstance<NoLousa> | null>,
  area: RefObject<HTMLDivElement | null>,
): Ampliacao {
  const ampliado = useRef<{ id: string; vista: Viewport } | null>(null)
  // espelho do ref para a tela desenhar o veu; o ref continua a fonte (os callbacks ficam estaveis)
  const [idAmpliado, setIdAmpliado] = useState<string | null>(null)
  const marcar = useCallback((valor: { id: string; vista: Viewport } | null) => {
    ampliado.current = valor
    setIdAmpliado(valor?.id ?? null)
  }, [])
  const voltar = useCallback(() => {
    const atual = ampliado.current
    marcar(null)
    if (atual) void instancia.current?.setViewport(atual.vista, { duration: duracao() })
  }, [instancia, marcar])
  const ampliar = useCallback(
    (quadroId: string) => {
      const flow = instancia.current
      const tela = area.current?.getBoundingClientRect()
      if (!flow || !tela || !flow.getNode(quadroId)) return
      const atual = ampliado.current
      if (atual?.id === quadroId) {
        voltar()
        return
      }
      // de um quadro ampliado para outro: a volta continua sendo a vista de antes do primeiro
      marcar({ id: quadroId, vista: atual?.vista ?? flow.getViewport() })
      enquadrarAmpliado(flow, tela, quadroId)
    },
    [instancia, area, marcar, voltar],
  )
  const irPara = useCallback(
    (quadroId: string) => {
      const flow = instancia.current
      const tela = area.current?.getBoundingClientRect()
      if (!flow || !tela || !flow.getNode(quadroId)) return
      marcar(null)
      enquadrar(flow, tela, quadroId, IR)
    },
    [instancia, area, marcar],
  )
  const mostrar = useCallback(
    (quadroId: string) => {
      const flow = instancia.current
      const tela = area.current?.getBoundingClientRect()
      if (!flow || !tela || !flow.getNode(quadroId)) return
      if (ampliado.current?.id === quadroId) enquadrarAmpliado(flow, tela, quadroId)
      else ampliar(quadroId)
    },
    [instancia, area, ampliar],
  )
  const esquecer = useCallback(() => {
    if (ampliado.current) marcar(null)
  }, [marcar])
  return useMemo(
    () => ({ ampliar, irPara, mostrar, esquecer, voltar, ampliado: idAmpliado }),
    [ampliar, irPara, mostrar, esquecer, voltar, idAmpliado],
  )
}
