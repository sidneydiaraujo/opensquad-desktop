import { useStore, ViewportPortal } from '@xyflow/react'
import { useEffect, useMemo, useRef, useState, type JSX } from 'react'
import { createPortal } from 'react-dom'
import { tituloDoFrame, type DocumentoBlocos } from '../../../../shared/blocos'
import { escolher, type Base } from './base'
import { janela } from './janelas'
import { paginas } from './procurar'

const MARGEM = { lado: 30, topo: 24, baixo: 84 }

/**
 * Cada frame e uma pagina (Fatia 53). A lousa ocupa a janela e o resto some atras de uma moldura da cor do chao; ao sair, a
 * vista volta para onde estava.
 */
export function Apresentar({ base, doc, frameId }: { base: Base; doc: DocumentoBlocos; frameId?: string }): JSX.Element | null {
  const ordem = useMemo(() => paginas(doc), [doc])
  const [i, setI] = useState(() => Math.max(0, ordem.findIndex((f) => f.id === frameId)))
  const [vista] = useState(() => base.instancia.current?.getViewport())
  const palco = useRef<HTMLDivElement>(null)
  const largura = useStore((s) => s.width)
  const altura = useStore((s) => s.height)
  const frame = ordem[Math.min(i, ordem.length - 1)]
  const total = ordem.length

  useEffect(() => {
    if (total === 0) {
      base.avisar('Crie um frame: cada frame vira uma página da apresentação.')
      janela.por(null)
    }
  }, [total, base])

  useEffect(() => {
    const raiz = document.documentElement
    raiz.dataset.apresentando = 'sim'
    escolher(base, [])
    palco.current?.focus()
    const tecla = (e: KeyboardEvent): void => {
      const passo = ['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0
      if (passo === 0 && e.key !== 'Escape') return
      e.preventDefault()
      e.stopImmediatePropagation()
      if (passo === 0) janela.por(null)
      else setI((v) => Math.min(total - 1, Math.max(0, v + passo)))
    }
    window.addEventListener('keydown', tecla, true)
    return () => {
      window.removeEventListener('keydown', tecla, true)
      delete raiz.dataset.apresentando
      // so depois de a lousa voltar ao tamanho dela
      if (vista) window.setTimeout(() => void base.instancia.current?.setViewport(vista), 60)
    }
  }, [base, vista, total])

  const c = frame?.caixa
  useEffect(() => {
    if (!c) return
    const [l, a] = [largura - 2 * MARGEM.lado, altura - MARGEM.topo - MARGEM.baixo]
    const zoom = Math.max(0.2, Math.min(2, l / c.largura, a / c.altura))
    void base.instancia.current?.setViewport({ x: MARGEM.lado + (l - c.largura * zoom) / 2 - c.x * zoom, y: MARGEM.topo + (a - c.altura * zoom) / 2 - c.y * zoom, zoom }, { duration: 450 })
  }, [base, c, largura, altura])

  if (!frame || !c) return null
  return (
    <>
      <ViewportPortal>
        <div className="palco-moldura" style={{ left: c.x, top: c.y, width: c.largura, height: c.altura }} />
      </ViewportPortal>
      {createPortal(
        <>
          <div className="palco-vidro" />
          <div ref={palco} className="palco-lousa" role="dialog" aria-modal="true" aria-label="Apresentação" tabIndex={-1}>
            <strong>{tituloDoFrame(frame) || 'Sem título'}</strong>
            <button type="button" aria-label="Página anterior" disabled={i === 0} onClick={() => setI(i - 1)}>‹</button>
            <span>{i + 1} de {total}</span>
            <button type="button" aria-label="Próxima página" disabled={i >= total - 1} onClick={() => setI(i + 1)}>›</button>
            <button type="button" className="sair" onClick={() => janela.por(null)}>Sair</button>
          </div>
        </>,
        document.body,
      )}
    </>
  )
}
