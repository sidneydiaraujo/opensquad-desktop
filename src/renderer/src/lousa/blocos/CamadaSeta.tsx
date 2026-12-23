// Ferramenta Seta (T49.4): armada, puxa de qualquer lugar a qualquer lugar. Sobre um bloco ou terminal, a ponta gruda
// nele; no vazio, fica solta. Um clique so cria uma seta curta. Esc desarma. Mesma ideia da CamadaDesenho.
import { useReactFlow } from '@xyflow/react'
import { useEffect, useState, type JSX, type PointerEvent } from 'react'
import type { Ponta } from '../../../../shared/blocos'
import '../../estilos/desenho.css'
import '../../estilos/setas.css'
import { pedirAviso } from '../foco'
import { acenderAlvo, motivoDoNao, noSobPonteiro } from './alvoDaSeta'
import type { Ponto } from './caminho'
import { ehClique } from './desenhar'

/** Comprimento da seta de um clique, em px da lousa. */
const SETA_DO_CLIQUE = 180

export function CamadaSeta({ aoCriar, aoSair }: { aoCriar(de: Ponta, para: Ponta): void; aoSair(): void }): JSX.Element {
  const flow = useReactFlow()
  const [arrasto, setArrasto] = useState<{ de: Ponto; ate: Ponto } | null>(null)

  useEffect(() => {
    const tecla = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      aoSair()
    }
    window.addEventListener('keydown', tecla)
    return () => {
      window.removeEventListener('keydown', tecla)
      acenderAlvo(null)
    }
  }, [aoSair])

  const ponta = (p: Ponto): Ponta => {
    const sob = noSobPonteiro(p)
    if (sob && sob !== 'fora') return sob
    const l = flow.screenToFlowPosition(p)
    return { tipo: 'livre', x: Math.round(l.x), y: Math.round(l.y) }
  }
  const acender = (p: Ponto, outra?: Ponta): void => {
    const alvo = ponta(p)
    acenderAlvo(alvo.tipo !== 'livre' && !(outra && motivoDoNao(outra, alvo)) ? alvo.id : null)
  }

  const soltar = (e: PointerEvent<HTMLDivElement>): void => {
    if (!arrasto) return
    const ate = { x: e.clientX, y: e.clientY }
    const de = ponta(arrasto.de)
    let para = ponta(ate)
    if (ehClique(arrasto.de, ate)) {
      const l = flow.screenToFlowPosition(ate)
      para = { tipo: 'livre', x: Math.round(l.x + SETA_DO_CLIQUE), y: Math.round(l.y) }
    }
    setArrasto(null)
    const nao = para.tipo === 'livre' ? null : motivoDoNao(de, para)
    if (nao) pedirAviso(nao)
    else aoCriar(de, para)
    aoSair()
  }

  return (
    <div
      className="camada-desenho nodrag nopan"
      data-desenhando="seta"
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        const p = { x: e.clientX, y: e.clientY }
        setArrasto({ de: p, ate: p })
      }}
      onPointerMove={(e) => {
        const p = { x: e.clientX, y: e.clientY }
        acender(p, arrasto ? ponta(arrasto.de) : undefined)
        if (arrasto) setArrasto({ ...arrasto, ate: p })
      }}
      onPointerUp={soltar}
      onPointerCancel={() => setArrasto(null)}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      {arrasto && <Previa {...arrasto} />}
      <p className="camada-desenho-dica" role="status">
        Puxe a seta de um lugar a outro · sobre um bloco ela gruda · Esc cancela
      </p>
    </div>
  )
}

/** A linha seguindo o mouse, em px da camada. */
function Previa({ de, ate }: { de: Ponto; ate: Ponto }): JSX.Element {
  const [base, setBase] = useState<DOMRect | null>(null)
  const p = base ?? { left: 0, top: 0 }
  return (
    <svg ref={(el) => { if (el && !base) setBase(el.getBoundingClientRect()) }} aria-hidden="true">
      <defs>
        <marker id="seta-previa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--marca)" />
        </marker>
      </defs>
      <line x1={de.x - p.left} y1={de.y - p.top} x2={ate.x - p.left} y2={ate.y - p.top} stroke="var(--marca)" strokeWidth={2.5} strokeDasharray="7 5" markerEnd="url(#seta-previa)" />
    </svg>
  )
}
