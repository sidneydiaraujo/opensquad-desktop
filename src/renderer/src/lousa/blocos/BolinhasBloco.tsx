import { Handle, Position } from '@xyflow/react'
import { useRef, type JSX } from 'react'
import { CLIQUE_PX } from '../despachoLinha'
import type { Lado } from './novoConector'
import '../../estilos/blocos.css'

const LADOS = [
  { lado: 'cima', posicao: Position.Top },
  { lado: 'baixo', posicao: Position.Bottom },
  { lado: 'esquerda', posicao: Position.Left },
  { lado: 'direita', posicao: Position.Right },
] as const

/**
 * As quatro bolinhas do bloco (T39.4): puxe de uma ate outro bloco ou ate um terminal para ligar; solte no
 * vazio e nasce um sticky ja ligado. Clique (sem arrastar) e nasce um bloco igual daquele lado, ja ligado
 * (0.4.20). Aparecem com o mouse sobre o bloco ou com ele selecionado (CSS). O lado de onde saiu nao fica
 * gravado: a ponta e flutuante (T39.3). `escondidas`: frame com o titulo em edicao (T39.6).
 *
 * O clique e nosso: o React Flow so avisa o gesto de ligar depois que o mouse anda, e o `onClick` passado
 * aqui substitui o "ligar clicando" dele (que nao usamos). `onMouseDown` nao pode ser tocado: e o dele.
 */
export function BolinhasBloco({ escondidas = false, aoClicar }: { escondidas?: boolean; aoClicar?: (lado: Lado) => void }): JSX.Element | null {
  const apertou = useRef<{ x: number; y: number } | null>(null)
  if (escondidas) return null
  return (
    <>
      {LADOS.map(({ lado, posicao }) => (
        <Handle
          key={lado}
          type="source"
          id={`conector-${lado}`}
          position={posicao}
          className="bolinha-bloco"
          title={aoClicar ? 'Clique para criar um igual deste lado · puxe até outro bloco ou terminal para ligar' : 'Puxe até outro bloco ou até um terminal para ligar; solte no vazio para um sticky novo'}
          onPointerDown={(e) => {
            apertou.current = { x: e.clientX, y: e.clientY }
          }}
          onClick={(e) => {
            const a = apertou.current
            apertou.current = null
            e.stopPropagation()
            if (!aoClicar || !a || Math.hypot(e.clientX - a.x, e.clientY - a.y) >= CLIQUE_PX) return
            aoClicar(lado)
          }}
        />
      ))}
    </>
  )
}
