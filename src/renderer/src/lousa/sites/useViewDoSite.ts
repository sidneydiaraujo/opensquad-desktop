// A ponte entre o corpo do quadro de site e a view nativa do main (CG-D2b, D91). A cada mudanca que importa (a vista
// da lousa, o no que anda ou muda de tamanho, a janela, um flutuante ou menu que aparece) ele mede o corpo com
// getBoundingClientRect, decide com `decidirVista` e so fala com o main quando o retangulo arredondado, o zoom ou
// a decisao (mostrar/esconder) mudou. Nunca manda URL: so o id do quadro e o retangulo.
import { useStoreApi } from '@xyflow/react'
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { esconderView, mostrarView } from './chamadasSite'
import { aoMudarLayout, flutuantesAgora, noProximoQuadro, sobreposicaoAbertaAgora } from './layoutVivo'
import {
  chaveDeEnvio,
  decidirVista,
  retanguloArredondado,
  retanguloDe,
  zoomParaEnvio,
  type DecisaoDaVista,
  type MotivoEscondido,
} from './regrasSite'

interface Opcoes {
  id: string
  corpo: RefObject<HTMLElement | null>
  /** Pagina fechada para liberar memoria: nada a mostrar ate acordar. */
  dormindo: boolean
  /** Marca o quadro como acordado (o estado da tela); o `mostrar` desta ponte e que reabre a pagina. */
  aoAcordar(): void
}

export interface VistaDoSite {
  /** Por que a pagina esta escondida agora (null = aparecendo, ou ainda nao medida). */
  motivo: MotivoEscondido | null
  /** "Dormindo · clique para abrir": acorda mesmo que o quadro nao possa aparecer agora. */
  acordar(): void
}

/** Ainda nao se disse nada ao main: o quadro comeca escondido, entao so se fala quando for mostrar. */
const ESCONDIDA = 'escondida'

/** O zoom que o main aceita (0,25 a 3). */
const noLimiteDoMain = (zoom: number): number => Math.min(3, Math.max(0.25, zoom))

/** Fala com o main so quando mudou: mostrar com outro retangulo ou zoom, ou esconder o que estava a mostra. */
function dizerAoMain(id: string, enviado: { current: string }, decisao: DecisaoDaVista, zoom: number): void {
  if (!decisao.mostrar) {
    if (enviado.current === ESCONDIDA) return
    enviado.current = ESCONDIDA
    esconderView(id).catch(() => undefined)
    return
  }
  const chave = chaveDeEnvio(decisao.retangulo, zoom)
  if (enviado.current === chave) return
  enviado.current = chave
  mostrarView(id, decisao.retangulo, zoomParaEnvio(zoom)).catch(() => {
    if (enviado.current === chave) enviado.current = ESCONDIDA // falhou: a proxima medida tenta de novo
  })
}

export function useViewDoSite({ id, corpo, dormindo, aoAcordar }: Opcoes): VistaDoSite {
  const fluxo = useStoreApi()
  const [motivo, setMotivo] = useState<MotivoEscondido | null>(null)
  const dormindoAgora = useRef(dormindo)
  const enviado = useRef<string>(ESCONDIDA)
  const acordou = useRef(false)
  const cancelar = useRef<(() => void) | null>(null)

  const recalcular = useCallback(() => {
    const el = corpo.current
    const areaEl = el?.closest('.react-flow')
    if (!el || !areaEl) return
    if (dormindoAgora.current) {
      enviado.current = ESCONDIDA
      setMotivo(null)
      return
    }
    const zoom = fluxo.getState().transform[2]
    const medida = retanguloDe(el.getBoundingClientRect())
    const decisao = decidirVista({
      corpo: medida,
      area: retanguloDe(areaEl.getBoundingClientRect()),
      flutuantes: flutuantesAgora(),
      zoom,
      sobreposto: sobreposicaoAbertaAgora(),
    })
    setMotivo(decisao.mostrar ? null : decisao.motivo)
    dizerAoMain(id, enviado, decisao, zoom)
    if (acordou.current) {
      acordou.current = false
      // acordou sem poder aparecer: a pagina abre mesmo assim (tira o "dormindo" do main) e some na hora
      if (!decisao.mostrar && medida.largura > 0 && medida.altura > 0) {
        mostrarView(id, retanguloArredondado(medida), noLimiteDoMain(zoom))
          .then(() => esconderView(id))
          .catch(() => undefined)
      }
    }
  }, [corpo, fluxo, id])

  const agendar = useCallback(() => {
    if (cancelar.current) return
    cancelar.current = noProximoQuadro(() => {
      cancelar.current = null
      recalcular()
    })
  }, [recalcular])

  useEffect(() => {
    dormindoAgora.current = dormindo
    agendar()
  }, [dormindo, agendar])

  useEffect(() => {
    const parar = [aoMudarLayout(agendar), fluxo.subscribe(agendar)]
    agendar()
    return () => {
      for (const f of parar) f()
      cancelar.current?.()
      cancelar.current = null
      enviado.current = ESCONDIDA
      esconderView(id).catch(() => undefined) // saiu da lousa: a pagina nativa nao pode ficar no ar
    }
  }, [agendar, fluxo, id])

  const acordar = useCallback(() => {
    acordou.current = true
    aoAcordar()
  }, [aoAcordar])

  return { motivo, acordar }
}
