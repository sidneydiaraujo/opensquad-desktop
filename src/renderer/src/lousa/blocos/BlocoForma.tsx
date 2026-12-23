import { memo, useMemo, type CSSProperties, type JSX, type ReactNode } from 'react'
import type { BlocoForma as Forma } from '../../../../shared/blocos'
import { areaTexto, caminhoForma } from './formas'

/** Traco da borda em px de tela da lousa (o caminho tem folga de metade dele). */
const TRACO = 2

interface Props {
  bloco: Forma
  /** Tamanho do no agora (durante o redimensionar ele muda antes do documento). */
  largura: number
  altura: number
  classeFonte: string
  /** Tamanho e peso da letra. */
  estilo?: CSSProperties
  /** O campo de texto: vai no retangulo util da forma, centrado. */
  children: ReactNode
}

/** A forma desenhada em SVG (T38.2): preenchida com a cor e contornada com a borda; o texto fica por cima. */
function BlocoFormaBase({ bloco, largura, altura, classeFonte, estilo, children }: Props): JSX.Element {
  const l = Math.max(1, largura)
  const a = Math.max(1, altura)
  const caminho = useMemo(() => caminhoForma(bloco.forma, l, a, TRACO / 2), [bloco.forma, l, a])
  const area = useMemo(() => areaTexto(bloco.forma, l, a), [bloco.forma, l, a])
  return (
    <div className={`bloco bloco-forma${bloco.vazada ? ' vazada' : ''}`}>
      <svg className="bloco-forma-svg" width={l} height={a} viewBox={`0 0 ${l} ${a}`} aria-hidden="true">
        <path d={caminho} fill={bloco.vazada ? 'none' : `var(--bloco-${bloco.cor})`} stroke={`var(--bloco-contorno-${bloco.borda})`} strokeWidth={TRACO} strokeLinejoin="round" />
      </svg>
      <div
        className={`bloco-forma-texto ${classeFonte}`}
        style={{ left: area.x, top: area.y, width: area.largura, height: area.altura, ...estilo }}
      >
        {children}
      </div>
    </div>
  )
}

export const BlocoForma = memo(BlocoFormaBase)
