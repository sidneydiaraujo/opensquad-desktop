// Alcas de redimensionar de um bloco: as mesmas do NodeResizer (linhas nas bordas, quadradinhos nos cantos).
// Na caixa de texto, o canto mantem a proporcao e avisa que a letra vai junto (escalaTexto.ts); a borda so muda o tamanho.
import { NodeResizeControl, ResizeControlVariant, type ControlLinePosition, type ControlPosition } from '@xyflow/react'
import type { JSX } from 'react'
import { marcarCanto } from './escalaTexto'

const LINHAS: ControlLinePosition[] = ['top', 'right', 'bottom', 'left']
const CANTOS: ControlPosition[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right']

interface Props {
  id: string
  visivel: boolean
  min: { l: number; a: number }
  /** Caixa de texto: o canto escala a letra. `aoPuxarCanto` liga a previa enquanto arrasta. */
  escalaPeloCanto?: { aoPuxarCanto(): void }
}

export function AlcasBloco({ id, visivel, min, escalaPeloCanto }: Props): JSX.Element | null {
  if (!visivel) return null
  const comum = { nodeId: id, minWidth: min.l, minHeight: min.a }
  return (
    <>
      {LINHAS.map((p) => (
        <NodeResizeControl key={p} {...comum} position={p} variant={ResizeControlVariant.Line} className="borda-bloco" />
      ))}
      {CANTOS.map((p) => (
        <NodeResizeControl
          key={p}
          {...comum}
          position={p}
          className="alca-bloco"
          keepAspectRatio={!!escalaPeloCanto}
          onResizeStart={
            escalaPeloCanto
              ? () => {
                  marcarCanto(id)
                  escalaPeloCanto.aoPuxarCanto()
                }
              : undefined
          }
        />
      ))}
    </>
  )
}
