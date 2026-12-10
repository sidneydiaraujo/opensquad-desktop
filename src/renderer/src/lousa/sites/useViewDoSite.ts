// A ponte entre o corpo do quadro de site e a view nativa do main (CG-D2b, D91). A cada mudanca que importa (a vista
// da lousa, o no que anda ou muda de tamanho, a janela, um flutuante ou menu que aparece) ele mede o corpo com
// getBoundingClientRect, decide com `decidirVista` e so fala com o main quando o retangulo arredondado, o zoom ou
// a decisao (mostrar/esconder) mudou. Nunca manda URL: so o id do quadro e o retangulo.
// CG-D2c: enquanto o corpo se mexe (pan, zoom, arrastar, redimensionar) a pagina fica ESCONDIDA (um `esconder` so, no
// comeco) e o corpo mostra o monograma; ela volta com um `mostrar` so, quando o retangulo fica parado por 150 ms.
// A view nativa anda por IPC, um passo atras do HTML: mostrar por quadro de animacao a faria "vazar" do quadro.
import { useStoreApi } from '@xyflow/react'
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { esconderView, mostrarView } from './chamadasSite'
import { aoMudarLayout, medirNoQuadro, type Medida } from './layoutVivo'
import {
  acompanharMovimento,
  chaveDeEnvio,
  comMovimento,
  decidirVista,
  faltaParaParar,
  retanguloArredondado,
  retanguloDe,
  SEM_MOVIMENTO,
  zoomParaEnvio,
  type DecisaoDaVista,
  type MotivoEscondido,
  type MovimentoDoCorpo,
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

/** Mede o corpo, acompanha o movimento e decide a vista (a pagina fica fora enquanto o corpo ainda se mexe). */
function decidirAgora(el: Element, areaEl: Element, c: { medida: Medida; zoom: number; antes: MovimentoDoCorpo; agora: number }) {
  const { medida, zoom, antes, agora } = c
  const medido = retanguloDe(el.getBoundingClientRect())
  const temCorpo = medido.largura > 0 && medido.altura > 0
  const proximo = acompanharMovimento(antes, temCorpo ? chaveDeEnvio(retanguloArredondado(medido), zoom) : null, agora)
  const vista = decidirVista({ corpo: medido, area: medida.area(areaEl), flutuantes: medida.flutuantes(), zoom, sobreposto: medida.sobreposto() })
  return { medido, proximo, decisao: comMovimento(vista, proximo, agora) }
}

export function useViewDoSite({ id, corpo, dormindo, aoAcordar }: Opcoes): VistaDoSite {
  const fluxo = useStoreApi()
  const [motivo, setMotivo] = useState<MotivoEscondido | null>(null)
  const dormindoAgora = useRef(dormindo)
  const enviado = useRef<string>(ESCONDIDA)
  const acordou = useRef(false)
  const cancelar = useRef<(() => void) | null>(null)
  const movimento = useRef<MovimentoDoCorpo>(SEM_MOVIMENTO)
  const relogio = useRef<number | null>(null)
  const medirDeNovo = useRef<() => void>(() => undefined)

  /** Marca a volta da pagina: quando o corpo completar 150 ms parado, mede de novo (nenhum quadro de animacao ajuda). */
  const voltarDepois = useCallback((ms: number) => {
    if (relogio.current !== null) window.clearTimeout(relogio.current)
    relogio.current = window.setTimeout(() => {
      relogio.current = null
      medirDeNovo.current()
    }, ms + 1)
  }, [])

  const recalcular = useCallback(
    (medida: Medida) => {
      const el = corpo.current
      const areaEl = el?.closest('.react-flow')
      if (!el || !areaEl) return
      if (dormindoAgora.current) {
        enviado.current = ESCONDIDA
        movimento.current = SEM_MOVIMENTO // a pagina nova que acorda aparece na hora, sem esperar
        setMotivo(null)
        return
      }
      const zoom = fluxo.getState().transform[2]
      const agora = Date.now()
      const { medido, decisao, proximo } = decidirAgora(el, areaEl, { medida, zoom, antes: movimento.current, agora })
      movimento.current = proximo
      const temCorpo = medido.largura > 0 && medido.altura > 0
      if (!decisao.mostrar && decisao.motivo === 'movendo') voltarDepois(faltaParaParar(movimento.current.mudouEm, agora))
      setMotivo(decisao.mostrar ? null : decisao.motivo)
      dizerAoMain(id, enviado, decisao, zoom)
      if (acordou.current) {
        acordou.current = false
        // acordou sem poder aparecer: a pagina abre mesmo assim (tira o "dormindo" do main) e some na hora
        if (!decisao.mostrar && temCorpo) {
          mostrarView(id, retanguloArredondado(medido), noLimiteDoMain(zoom))
            .then(() => esconderView(id))
            .catch(() => undefined)
        }
      }
    },
    [corpo, fluxo, id, voltarDepois],
  )

  const agendar = useCallback(() => {
    if (cancelar.current) return
    // um quadro de animacao so para todos os sites: as medidas comuns sao feitas uma vez e repartidas (layoutVivo)
    cancelar.current = medirNoQuadro((medida) => {
      cancelar.current = null
      recalcular(medida)
    })
  }, [recalcular])
  useEffect(() => {
    medirDeNovo.current = agendar
  }, [agendar])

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
      if (relogio.current !== null) window.clearTimeout(relogio.current)
      relogio.current = null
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
