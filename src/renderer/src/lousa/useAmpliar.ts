// Ampliar um quadro (T8.4, F6a, F8c): duplo clique no cabecalho (ou o botao) faz o quadro CRESCER por cima de um
// veu, ate a area da foto ampliado.png; a camera nao se mexe e a letra fica em 100% (o cartao e desenhado em
// estilo inline, ver cartaoAmpliado.ts e QuadroNode). De novo no mesmo quadro, ou um clique no veu, volta.
// Posicao e tamanho salvos dos quadros nao mudam. So o `irPara` e o `mostrar` de um quadro fora da tela movem a camera.
import { getViewportForBounds, type ReactFlowInstance, type Viewport } from '@xyflow/react'
import { createContext, useCallback, useMemo, useRef, useState, type RefObject } from 'react'
import { quadroNaTela } from './cartaoAmpliado'
import { caixaDoNo, type NoLousa } from './nos'

const DURACAO_MS = 300

/** "Reduzir movimento" ligado no Windows (e nas provas): a camera vai direto, sem animar. */
const duracao = (): number => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DURACAO_MS)
/** Os limites de zoom da lousa. */
const ZOOM_MENOR = 0.2
/** "Ir ao quadro" (Ctrl+K, notificacao): mais folga e sem passar de 100%. */
const IR = { folga: 0.2, zoomMaior: 1 }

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

/** Quadro fora da tela: a camera o enquadra antes de ampliar (so isso o `mostrar` garante). Devolve se moveu. */
function levarSeFora(flow: ReactFlowInstance<NoLousa>, caixa: DOMRect, quadroId: string): boolean {
  const no = flow.getNode(quadroId)
  const tela = { largura: caixa.width, altura: caixa.height }
  if (!no || quadroNaTela(caixaDoNo(no), flow.getViewport(), tela)) return false
  enquadrar(flow, caixa, quadroId, IR)
  return true
}

export interface Ampliacao {
  ampliar(quadroId: string): void
  /** Enquadra o quadro com a camera, sem zoom acima de 100% (Ctrl+K, notificacao); nao volta no segundo pedido. */
  irPara(quadroId: string): void
  /** Amplia o quadro e fica ampliado (historico da lateral, D48): o segundo pedido nao volta; fora da tela, leva a camera antes. */
  mostrar(quadroId: string): void
  /** O usuario mexeu na vista: o proximo ⤢ amplia de novo, em vez de voltar (D38). */
  esquecer(): void
  /** Clique no veu: o quadro volta ao lugar e ao tamanho de antes (e a camera, se foi levada a ele). */
  voltar(): void
  /** Id do quadro ampliado (com o veu na lousa), ou null. */
  ampliado: string | null
}

/** Vista de antes de ampliar; `moveu`: a camera foi levada ao quadro (estava fora da tela) e a volta a desfaz. */
interface EstadoAmpliado {
  id: string
  vista: Viewport
  moveu: boolean
}

export function useAmpliar(
  instancia: RefObject<ReactFlowInstance<NoLousa> | null>,
  area: RefObject<HTMLDivElement | null>,
): Ampliacao {
  const ampliado = useRef<EstadoAmpliado | null>(null)
  // espelho do ref para a tela desenhar o veu; o ref continua a fonte (os callbacks ficam estaveis)
  const [idAmpliado, setIdAmpliado] = useState<string | null>(null)
  const marcar = useCallback((valor: EstadoAmpliado | null) => {
    ampliado.current = valor
    setIdAmpliado(valor?.id ?? null)
  }, [])
  const voltar = useCallback(() => {
    const atual = ampliado.current
    marcar(null)
    // a camera so volta se foi levada ao quadro; ampliar normal nao mexeu nela
    if (atual?.moveu) void instancia.current?.setViewport(atual.vista, { duration: duracao() })
  }, [instancia, marcar])
  /** Amplia (ou, com `alternar`, volta se ja e este). A camera so anda se o quadro estiver fora da tela. */
  const abrir = useCallback(
    (quadroId: string, alternar: boolean) => {
      const flow = instancia.current
      const caixa = area.current?.getBoundingClientRect()
      if (!flow || !caixa || !flow.getNode(quadroId)) return
      const atual = ampliado.current
      if (atual?.id === quadroId) {
        if (alternar) voltar()
        return
      }
      // de um quadro ampliado para outro: a volta continua sendo a vista de antes do primeiro
      const antes = atual ?? { vista: flow.getViewport(), moveu: false }
      const fora = levarSeFora(flow, caixa, quadroId)
      marcar({ id: quadroId, vista: antes.vista, moveu: antes.moveu || fora })
    },
    [instancia, area, marcar, voltar],
  )
  const ampliar = useCallback((quadroId: string) => abrir(quadroId, true), [abrir])
  const mostrar = useCallback((quadroId: string) => abrir(quadroId, false), [abrir])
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
  const esquecer = useCallback(() => {
    if (ampliado.current) marcar(null)
  }, [marcar])
  return useMemo(
    () => ({ ampliar, irPara, mostrar, esquecer, voltar, ampliado: idAmpliado }),
    [ampliar, irPara, mostrar, esquecer, voltar, idAmpliado],
  )
}
