import { BaseEdge, EdgeLabelRenderer, getBezierPath, getSmoothStepPath, getStraightPath, type EdgeProps } from '@xyflow/react'
import { memo, type JSX } from 'react'
import { corDoConector, type ArestaConector } from './arestasConectores'
import { pontasFlutuantes } from './pontas'

/** O caminho de cada estilo; os tres helpers devolvem [caminho, xDoMeio, yDoMeio, ...]. */
function caminhoDo(estilo: 'reto' | 'curvo' | 'cotovelo', p: ReturnType<typeof pontasFlutuantes>): [string, number, number] {
  const base = { sourceX: p.sx, sourceY: p.sy, targetX: p.tx, targetY: p.ty }
  if (estilo === 'reto') return getStraightPath(base).slice(0, 3) as [string, number, number]
  const comLados = { ...base, sourcePosition: p.sPos, targetPosition: p.tPos }
  if (estilo === 'curvo') return getBezierPath(comLados).slice(0, 3) as [string, number, number]
  return getSmoothStepPath(comLados).slice(0, 3) as [string, number, number]
}

/**
 * Conector entre blocos, ou de um bloco a um quadro (T39.3). O React Flow entrega o centro de cada no (a ponta
 * "centro"); com o tamanho que vem no `data`, a linha e cortada na borda do lado mais perto do outro no.
 */
function ConectorEdgeBase({ id, data, sourceX, sourceY, targetX, targetY, selected, markerStart, markerEnd }: EdgeProps<ArestaConector>): JSX.Element | null {
  if (!data) return null
  const { conector, de, para, contexto } = data
  const pontas = pontasFlutuantes(
    { cx: sourceX, cy: sourceY, largura: de.largura, altura: de.altura },
    { cx: targetX, cy: targetY, largura: para.largura, altura: para.altura },
  )
  const [caminho, x, y] = caminhoDo(conector.estilo, pontas)
  const rotulo = conector.rotulo ?? (contexto ? 'contexto' : '')
  // selecionada, a linha guarda a cor dela (a troca de cor no menu aparece na hora) e ganha um brilho em volta
  const estilo = {
    stroke: corDoConector(conector, contexto),
    strokeWidth: selected ? 3 : 2,
    strokeDasharray: conector.traco === 'tracejado' ? '6 5' : undefined,
    filter: selected ? 'drop-shadow(0 0 3px var(--destaque))' : undefined,
  }
  return (
    <>
      <BaseEdge id={id} path={caminho} style={estilo} markerStart={markerStart} markerEnd={markerEnd} interactionWidth={12} />
      {rotulo && (
        <EdgeLabelRenderer>
          <div
            className={`rotulo-conector nodrag nopan${contexto ? ' contexto' : ''}`}
            data-conector={id}
            style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }}
          >
            {rotulo}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
}

export const ConectorEdge = memo(ConectorEdgeBase)
