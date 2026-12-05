import { Handle, Position } from '@xyflow/react'
import type { JSX } from 'react'
import '../../estilos/blocos.css'

/**
 * Ponto invisivel no centro do no, onde o conector se prende (T39.3). Sao dois: o React Flow procura a ponta
 * de saida so entre os handles "source" e a de chegada so entre os "target". A linha sai do centro e o
 * ConectorEdge a corta na borda; ninguem puxa daqui.
 * `conector` (so no quadro, T39.4): o handle discreto no meio da borda de baixo, de onde se puxa a linha ate
 * um bloco. Fica longe da bolinha do time (direita) e fora do terminal (abaixo da borda).
 */
export function PontaCentro({ conector = false }: { conector?: boolean }): JSX.Element {
  return (
    <>
      <Handle type="source" id="centro" position={Position.Top} isConnectable={false} className="ponta-centro" />
      <Handle type="target" id="centro" position={Position.Top} isConnectable={false} className="ponta-centro" />
      {conector && (
        <Handle
          type="source"
          id="conector"
          position={Position.Bottom}
          className="bolinha-conector-quadro"
          title="Puxe até um bloco: ele vira contexto deste terminal"
        />
      )}
    </>
  )
}
