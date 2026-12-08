// Icone unico da tela: desenha, a partir de ICONES (icones.ts), um SVG 24x24 de traco em currentColor.
// Sem `titulo` o icone e decorativo (aria-hidden); com `titulo` vira uma imagem com nome.
import type { JSX } from 'react'
import '../estilos/icone.css'
import { ICONES, VIEWBOX, type ElementoIcone, type NomeIcone } from './icones'

interface Props {
  nome: NomeIcone
  /** Lado em px. Padrao 18; a tela usa de 16 a 20 (menos nos lugares onde o desenho antigo era menor). */
  tamanho?: number
  className?: string
  titulo?: string
  /** Espessura do traco na grade 24 (padrao 1,75). */
  traco?: number
}

function Elemento({ el }: { el: ElementoIcone }): JSX.Element {
  const extra = {
    ...(el.preenche !== undefined ? { fill: 'currentColor', fillOpacity: el.preenche } : {}),
    ...(el.tracejado ? { strokeDasharray: el.tracejado } : {}),
  }
  switch (el.t) {
    case 'path':
      return <path d={el.d} {...extra} />
    case 'circle':
      return <circle cx={el.cx} cy={el.cy} r={el.r} {...extra} />
    case 'rect':
      return <rect x={el.x} y={el.y} width={el.width} height={el.height} rx={el.rx} {...extra} />
    case 'line':
      return <line x1={el.x1} y1={el.y1} x2={el.x2} y2={el.y2} {...extra} />
    case 'polyline':
      return <polyline points={el.points} {...extra} />
  }
}

export function Icone({ nome, tamanho = 18, className, titulo, traco = 1.75 }: Props): JSX.Element {
  const elementos: readonly ElementoIcone[] = ICONES[nome]
  return (
    <svg
      className={className ? `icone ${className}` : 'icone'}
      viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
      width={tamanho}
      height={tamanho}
      strokeWidth={traco}
      {...(titulo ? { role: 'img' } : { 'aria-hidden': true })}
    >
      {titulo && <title>{titulo}</title>}
      {elementos.map((el, i) => (
        <Elemento key={i} el={el} />
      ))}
    </svg>
  )
}
