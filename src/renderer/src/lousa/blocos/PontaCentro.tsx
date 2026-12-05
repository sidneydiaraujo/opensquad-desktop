import { Handle, Position } from '@xyflow/react'
import type { JSX } from 'react'
import '../../estilos/blocos.css'

/**
 * Ponto invisivel no centro do no, onde o conector se prende (T39.3). Sao dois: o React Flow procura a ponta
 * de saida so entre os handles "source" e a de chegada so entre os "target". A linha sai do centro e o
 * ConectorEdge a corta na borda; ninguem puxa daqui (o gesto e da T39.4).
 */
export function PontaCentro(): JSX.Element {
  return (
    <>
      <Handle type="source" id="centro" position={Position.Top} isConnectable={false} className="ponta-centro" />
      <Handle type="target" id="centro" position={Position.Top} isConnectable={false} className="ponta-centro" />
    </>
  )
}
