// O lugar da barra da esquerda (D113): fixa, ou recolhida numa setinha na borda que abre quando o mouse encosta. Os
// botoes continuam montados e so deslizam: a caixa da forma aberta, por exemplo, nao se perde. Recolhida, quem conta como
// "por cima da lousa" (data-sobre-lousa, os quadros de site se escondem dele) e so a setinha.
import { Panel } from '@xyflow/react'
import { useCallback, useEffect, useRef, useState, type FocusEvent, type JSX, type PointerEvent, type ReactNode } from 'react'
import { barraRecolhida, useJeitoDaBarra } from '../../ambiente/barra'
import { Icone } from '../../componentes/Icone'

/** Tempo com o mouse fora antes de recolher: da para passar pelo vao ate a dica ou a caixa da forma. */
const ESPERA_PARA_RECOLHER_MS = 450

const comMouse = (e: PointerEvent): boolean => e.pointerType !== 'touch'

export function CascaDaBarra({ emUso, children }: { emUso: boolean; children: ReactNode }): JSX.Element {
  const jeito = useJeitoDaBarra()
  const [perto, setPerto] = useState(false)
  const relogio = useRef<number | undefined>(undefined)
  const caixa = useRef<HTMLDivElement>(null)
  const recolhida = barraRecolhida(jeito, perto, emUso)

  const abrir = useCallback(() => {
    window.clearTimeout(relogio.current)
    setPerto(true)
  }, [])
  const sair = useCallback(() => {
    window.clearTimeout(relogio.current)
    relogio.current = window.setTimeout(() => setPerto(false), ESPERA_PARA_RECOLHER_MS)
  }, [])
  useEffect(() => () => window.clearTimeout(relogio.current), [])
  // apertar em outro lugar (desenhar, clicar num quadro) recolhe na hora; e o unico jeito de fechar no toque
  useEffect(() => {
    if (jeito !== 'recolhe' || !perto) return
    const fora = (e: globalThis.PointerEvent): void => {
      if (!caixa.current?.contains(e.target as Node)) setPerto(false)
    }
    window.addEventListener('pointerdown', fora, true)
    return () => window.removeEventListener('pointerdown', fora, true)
  }, [jeito, perto])

  return (
    <Panel
      ref={caixa}
      position="top-left"
      className={`barra-ferramentas${jeito === 'recolhe' ? ' barra-recolhe' : ''}${recolhida ? ' barra-recolhida' : ''}`}
      data-sobre-lousa={recolhida ? undefined : true}
      // arrastando a lousa ou um quadro por cima da borda: nao abre
      onPointerEnter={(e: PointerEvent) => comMouse(e) && e.buttons === 0 && abrir()}
      onPointerLeave={(e: PointerEvent) => comMouse(e) && sair()}
      onFocus={abrir}
      onBlur={(e: FocusEvent) => !caixa.current?.contains(e.relatedTarget) && sair()}
    >
      {jeito === 'recolhe' && (
        <button
          type="button"
          className="barra-setinha"
          data-sobre-lousa={recolhida || undefined}
          aria-label="Mostrar a barra de ferramentas"
          aria-expanded={!recolhida}
          onMouseDown={(e) => e.preventDefault()}
          onClick={abrir}
        >
          <Icone nome="dir" tamanho={14} traco={2.5} />
        </button>
      )}
      <div className="barra-conteudo" role="toolbar" aria-orientation="vertical" aria-label="Ferramentas da lousa">
        {children}
      </div>
    </Panel>
  )
}
