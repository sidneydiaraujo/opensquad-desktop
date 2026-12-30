import { memo, useMemo, type CSSProperties, type JSX, type ReactNode } from 'react'
import type { BlocoForma as Forma } from '../../../../shared/blocos'
import { PX_CONTORNO, contornoDoBloco, riscos } from '../../../../shared/blocos/contorno'
import { areaTexto, caminhoForma } from './formas'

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
  const linha = contornoDoBloco(bloco)!
  const px = PX_CONTORNO[linha.espessura]
  // o caminho tem folga de metade da linha
  const caminho = useMemo(() => caminhoForma(bloco.forma, l, a, px / 2), [bloco.forma, l, a, px])
  const area = useMemo(() => areaTexto(bloco.forma, l, a), [bloco.forma, l, a])
  return (
    <div className={`bloco bloco-forma${bloco.vazada ? ' vazada' : ''}`}>
      <svg className="bloco-forma-svg" width={l} height={a} viewBox={`0 0 ${l} ${a}`} aria-hidden="true">
        <path d={caminho} fill={bloco.vazada ? 'none' : `var(--bloco-${bloco.cor})`} stroke={`var(--bloco-contorno-${bloco.borda})`} strokeWidth={px} strokeDasharray={riscos(linha).join(' ') || undefined} strokeLinecap={linha.traco === 'pontilhado' ? 'round' : undefined} strokeLinejoin="round" />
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
