import { Handle, Position, useNodeId, useStore, useStoreApi } from '@xyflow/react'
import { useRef, useState, type JSX } from 'react'
import type { Bloco } from '../../../../shared/blocos'
import { CLIQUE_PX } from '../despachoLinha'
import { DICA_CLONE, fantasmaDoClone, type Fantasma } from './fantasmaClone'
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
 * vazio e a seta fica solta, com a escolha de por uma forma ou um bloco de notas na ponta (Fatia 55). Clique (sem arrastar) e nasce um bloco igual daquele lado, ja ligado
 * (0.4.20). Aparecem com o mouse sobre o bloco ou com ele selecionado (CSS). O lado de onde saiu nao fica
 * gravado: a ponta e flutuante (T39.3). `escondidas`: frame com o titulo em edicao (T39.6).
 *
 * Com o mouse numa bolinha (que clona), aparece o fantasma: a dica escura e um retangulo tracejado onde o clone
 * vai nascer (F15b; a conta e a do proprio clique, em `caixaDoClone`).
 *
 * O clique e nosso: o React Flow so avisa o gesto de ligar depois que o mouse anda, e o `onClick` passado
 * aqui substitui o "ligar clicando" dele (que nao usamos). `onMouseDown` nao pode ser tocado: e o dele.
 */
export function BolinhasBloco({ escondidas = false, aoClicar }: { escondidas?: boolean; aoClicar?: (lado: Lado) => void }): JSX.Element | null {
  const apertou = useRef<{ x: number; y: number } | null>(null)
  const id = useNodeId()
  const store = useStoreApi()
  // so o tipo (um texto) entra no store: o frame nao clona, entao nao ganha fantasma
  const ehFrame = useStore((s) => (id ? (s.nodeLookup.get(id)?.data as { bloco?: Bloco } | undefined)?.bloco?.tipo === 'frame' : false))
  const [fantasma, setFantasma] = useState<{ lado: Lado; caixa: Fantasma } | null>(null)
  if (escondidas) return null
  const mostrar = (lado: Lado): void => {
    if (!aoClicar || !id || ehFrame) return
    // os blocos vem dos nos da tela, lidos so agora (nao a cada mudanca do store)
    const blocos = [...store.getState().nodeLookup.values()].flatMap((n) => {
      const b = (n.data as { bloco?: Bloco }).bloco
      return n.type === 'bloco' && b ? [b] : []
    })
    const caixa = fantasmaDoClone(blocos, id, lado)
    setFantasma(caixa ? { lado, caixa } : null)
  }
  return (
    <>
      {fantasma && (
        <span
          className={`fantasma-clone lado-${fantasma.lado}`}
          aria-hidden="true"
          style={{ left: fantasma.caixa.dx, top: fantasma.caixa.dy, width: fantasma.caixa.largura, height: fantasma.caixa.altura }}
        >
          <span className="fantasma-clone-dica">{DICA_CLONE}</span>
        </span>
      )}
      {LADOS.map(({ lado, posicao }) => (
        <Handle
          key={lado}
          type="source"
          id={`conector-${lado}`}
          position={posicao}
          className="bolinha-bloco"
          title={aoClicar && !ehFrame ? 'Puxe até outro bloco ou terminal para ligar' : 'Puxe até outro bloco ou até um terminal para ligar; solte no vazio para deixar a seta solta ou criar um bloco'}
          onPointerEnter={() => mostrar(lado)}
          onPointerLeave={() => setFantasma(null)}
          onPointerDown={(e) => {
            apertou.current = { x: e.clientX, y: e.clientY }
            setFantasma(null)
          }}
          onClick={(e) => {
            const a = apertou.current
            apertou.current = null
            setFantasma(null)
            e.stopPropagation()
            if (!aoClicar || !a || Math.hypot(e.clientX - a.x, e.clientY - a.y) >= CLIQUE_PX) return
            aoClicar(lado)
          }}
        />
      ))}
    </>
  )
}
