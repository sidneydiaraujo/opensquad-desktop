// Criar bloco desenhando (0.4.20): com a ferramenta armada, uma camada cobre a lousa e escuta o mouse.
// Apertar e arrastar mostra a caixa; soltar cria o bloco nela. Clique simples cria no tamanho padrao. Esc desarma.
import { useReactFlow } from '@xyflow/react'
import { useEffect, useRef, useState, type JSX, type PointerEvent } from 'react'
import type { Caixa, TipoForma } from '../../../../shared/blocos'
import '../../estilos/desenho.css'
import { formaArmada, ultimaForma } from '../barra/formaArmada'
import type { TipoBlocoNovo } from '../foco'
import { caixaDesenhada, ehClique } from './desenhar'

interface Props {
  tipo: TipoBlocoNovo
  /** `forma` so vem com o tipo forma: a que se escolheu na barra antes de desenhar (T43.2). */
  aoCriar(tipo: TipoBlocoNovo, caixa: Caixa, forma?: TipoForma): void
  aoSair(): void
}

interface Arrasto {
  inicio: { x: number; y: number }
  fim: { x: number; y: number }
}

const NOMES: Record<TipoBlocoNovo, string> = {
  sticky: 'o sticky',
  texto: 'o texto',
  forma: 'a forma',
  frame: 'o frame',
}

/** A previa em px da camada (a tela), entre os dois pontos. */
function previa(a: Arrasto, base: DOMRect): React.CSSProperties {
  return {
    left: Math.min(a.inicio.x, a.fim.x) - base.left,
    top: Math.min(a.inicio.y, a.fim.y) - base.top,
    width: Math.abs(a.fim.x - a.inicio.x),
    height: Math.abs(a.fim.y - a.inicio.y),
  }
}

export function CamadaDesenho({ tipo, aoCriar, aoSair }: Props): JSX.Element {
  const flow = useReactFlow()
  const camada = useRef<HTMLDivElement>(null)
  const [arrasto, setArrasto] = useState<Arrasto | null>(null)

  useEffect(() => {
    const tecla = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      aoSair()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [aoSair])

  const apertar = (e: PointerEvent<HTMLDivElement>): void => {
    // so o botao esquerdo desenha; meio e direito seguem movendo a vista pelo usePanoMeio
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = { x: e.clientX, y: e.clientY }
    setArrasto({ inicio: p, fim: p })
  }
  const mover = (e: PointerEvent<HTMLDivElement>): void => {
    if (arrasto) setArrasto({ ...arrasto, fim: { x: e.clientX, y: e.clientY } })
  }
  const soltar = (e: PointerEvent<HTMLDivElement>): void => {
    if (!arrasto) return
    const fim = { x: e.clientX, y: e.clientY }
    setArrasto(null)
    const inicio = flow.screenToFlowPosition(arrasto.inicio)
    const caixa = caixaDesenhada(tipo, inicio, flow.screenToFlowPosition(fim), ehClique(arrasto.inicio, fim))
    aoCriar(tipo, caixa, tipo === 'forma' ? formaArmada(ultimaForma()) : undefined)
    aoSair()
  }

  const base = camada.current?.getBoundingClientRect()
  const mostrar = arrasto && base && !ehClique(arrasto.inicio, arrasto.fim)
  return (
    <div
      ref={camada}
      className="camada-desenho nodrag nopan"
      data-desenhando={tipo}
      onPointerDown={apertar}
      onPointerMove={mover}
      onPointerUp={soltar}
      onPointerCancel={() => setArrasto(null)}
      // o duplo clique da lousa abre um terminal: aqui nao
      onDoubleClick={(e) => e.stopPropagation()}
    >
      {mostrar && <div className={`camada-desenho-previa previa-${tipo}`} style={previa(arrasto, base)} />}
      <p className="camada-desenho-dica" role="status">
        Clique ou arraste para criar {NOMES[tipo]} · Esc cancela
      </p>
    </div>
  )
}
