// Icones de traco unico (18px, currentColor) da barra de ferramentas. SVG proprio, sem emoji.
import type { JSX } from 'react'
import type { IdFerramenta } from './ferramentas'

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

const DESENHOS: Record<IdFerramenta, JSX.Element> = {
  selecionar: <path d="M5 3l14 8-6 1.5L10 19z" />,
  mover: (
    <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V5.5a1.5 1.5 0 0 1 3 0V12M17 8.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-4.8-2.4L4.6 15a1.6 1.6 0 0 1 2.5-2L8 14" />
  ),
  sticky: <path d="M4.5 4.5h15v10l-5 5h-10zM14.5 19.5v-5h5" />,
  texto: <path d="M5 6.5V5h14v1.5M12 5v14M9 19h6" />,
  forma: (
    <>
      <rect x="3.5" y="10.5" width="9" height="9" rx="1.5" />
      <circle cx="15.5" cy="8.5" r="5" />
    </>
  ),
  frame: <path d="M7 3.5v17M17 3.5v17M3.5 7h17M3.5 17h17" />,
  templates: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </>
  ),
  desfazer: <path d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />,
  refazer: <path d="M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />,
}

export const IconeFerramenta = ({ id }: { id: IdFerramenta }): JSX.Element => (
  <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true" {...P}>
    {DESENHOS[id]}
  </svg>
)
