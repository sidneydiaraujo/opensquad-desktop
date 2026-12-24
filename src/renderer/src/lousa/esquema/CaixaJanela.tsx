import { useEffect, useRef, type JSX, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { janela } from './janelas'

export const fecharJanela = (): void => janela.por(null)

/** Caixa no meio da tela. `role="dialog"` desliga as teclas da lousa; Esc e o clique fora fecham. */
export function Caixa({ titulo, classe = '', children }: { titulo: string; classe?: string; children: ReactNode }): JSX.Element {
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const antes = document.activeElement
    if (!caixa.current?.contains(antes)) caixa.current?.focus()
    const esc = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      fecharJanela()
    }
    window.addEventListener('keydown', esc, true)
    return () => {
      window.removeEventListener('keydown', esc, true)
      if (antes instanceof HTMLElement) antes.focus()
    }
  }, [])
  return createPortal(
    <div className="janela-esquema-fundo" onPointerDown={(e) => e.target === e.currentTarget && fecharJanela()}>
      <div ref={caixa} className={`janela-esquema ${classe}`} role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}>
        <h2>{titulo}</h2>
        {children}
      </div>
    </div>,
    document.body,
  )
}
