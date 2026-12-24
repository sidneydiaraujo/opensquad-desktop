import { memo, type JSX } from 'react'
import { ALTURA_PONTA, DESENHO, TODAS_AS_PONTAS } from './pontasDeSeta'
import type { Ponta } from './opcoesConector'

/** Os <marker> que as setas usam: um so para a lousa inteira. */
export const DefsPontas = memo(function DefsPontas(): JSX.Element {
  return (
    <svg className="defs-pontas" width={0} height={0} style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {TODAS_AS_PONTAS.map(({ id, ponta, espessura }) => {
          const { largura, ref, d, traco, escala } = DESENHO[ponta]
          const altura = ALTURA_PONTA[espessura] * escala
          return (
            <marker key={id} id={id} viewBox={`0 0 ${largura} 10`} refX={ref} refY={5} markerUnits="userSpaceOnUse" markerWidth={(altura * largura) / 10} markerHeight={altura} orient="auto-start-reverse">
              <path d={d} {...(traco ? { fill: 'none', stroke: 'context-stroke', strokeWidth: traco, strokeLinecap: 'round', strokeLinejoin: 'round' } : { fill: 'context-stroke' })} />
            </marker>
          )
        })}
      </defs>
    </svg>
  )
})

/** O desenho da ponta no menu da seta: um tracinho com ela no lado certo. */
export function DesenhoDaPonta({ ponta, qual }: { ponta: Ponta; qual: 'de' | 'para' }): JSX.Element {
  const [x1, x2] = qual === 'de' ? [24, 6] : [2, 20]
  return (
    <svg width={26} height={12} viewBox="0 0 26 12" aria-hidden="true">
      <line x1={x1} y1={6} x2={x2} y2={6} stroke="currentColor" strokeWidth={1.5} markerEnd={ponta === 'nenhuma' ? undefined : `url(#ponta-${ponta}-fina)`} />
    </svg>
  )
}
