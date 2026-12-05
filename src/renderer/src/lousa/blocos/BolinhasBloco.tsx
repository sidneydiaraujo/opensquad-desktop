import { Handle, Position } from '@xyflow/react'
import type { JSX } from 'react'
import '../../estilos/blocos.css'

const LADOS = [
  { lado: 'cima', posicao: Position.Top },
  { lado: 'baixo', posicao: Position.Bottom },
  { lado: 'esquerda', posicao: Position.Left },
  { lado: 'direita', posicao: Position.Right },
] as const

/**
 * As quatro bolinhas do bloco (T39.4): puxe de uma ate outro bloco ou ate um terminal para ligar; solte no
 * vazio e nasce um sticky ja ligado. Aparecem com o mouse sobre o bloco ou com ele selecionado (CSS).
 * O lado de onde saiu nao fica gravado: a ponta e flutuante (T39.3). `escondidas`: frame com o titulo em
 * edicao (T39.6).
 */
export function BolinhasBloco({ escondidas = false }: { escondidas?: boolean }): JSX.Element | null {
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
          title="Puxe até outro bloco ou até um terminal para ligar; solte no vazio para um sticky novo"
        />
      ))}
    </>
  )
}
