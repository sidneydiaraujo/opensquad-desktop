/*
 * Posicao do texto (T43.1): o botao da barra com o desenho do alinhamento atual (tres tracos) e a mini grade 3x3
 * (esquerda, centro, direita x cima, meio, baixo) que ele abre. Escolher muda na hora; Esc e clique fora fecham.
 */
import { useEffect, useRef, type JSX, type KeyboardEvent } from 'react'
import type { Alinhamento } from '../../../../shared/blocos'
import '../../estilos/alinhar.css'
import { andarGrade, CELULAS, mesmoAlinhamento, rotuloAlinhamento } from './alinhar'

/** Tres tracos de larguras diferentes, juntos num bloco que sobe, centra ou desce e encosta no lado escolhido. */
export function IconeAlinhar({ a }: { a: Alinhamento }): JSX.Element {
  const larguras = [14, 9, 12]
  const topo = a.v === 'cima' ? 2 : a.v === 'meio' ? 5 : 8
  return (
    <svg width={18} height={18} viewBox="0 0 18 18" aria-hidden="true">
      {larguras.map((l, i) => {
        const x = a.h === 'esquerda' ? 2 : a.h === 'centro' ? (18 - l) / 2 : 16 - l
        return <rect key={i} className="alinhar-traco" x={x} y={topo + i * 3} width={l} height={1.75} rx={0.875} fill="currentColor" />
      })}
    </svg>
  )
}

interface Props {
  /** O alinhamento de toda a selecao quando e um so; mais de um (ou nenhum) = nenhuma celula marcada. */
  atual: Alinhamento | null
  escolher(a: Alinhamento): void
  fechar(): void
}

/** A grade: 9 botoes em linhas; foca o atual (ou o primeiro) ao abrir; setas andam nas duas direcoes. */
export function GradeAlinhar({ atual, escolher, fechar }: Props): JSX.Element {
  const caixa = useRef<HTMLDivElement>(null)
  const inicial = useRef(Math.max(0, CELULAS.findIndex((c) => atual !== null && mesmoAlinhamento(c, atual))))
  useEffect(() => {
    caixa.current?.querySelectorAll('button')[inicial.current]?.focus()
  }, [])
  const tecla = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      fechar()
      return
    }
    const lista = [...(caixa.current?.querySelectorAll('button') ?? [])]
    const proximo = andarGrade(lista.indexOf(document.activeElement as HTMLButtonElement), e.key)
    if (proximo === null) return
    e.preventDefault()
    lista[proximo]?.focus()
  }
  return (
    <div className="barra-menu barra-menu-alinhar" role="group" aria-label="Posição do texto" ref={caixa} onKeyDown={tecla}>
      {CELULAS.map((c) => {
        const marcada = atual !== null && mesmoAlinhamento(c, atual)
        return (
          <button
            key={`${c.v}-${c.h}`}
            type="button"
            className={marcada ? 'atual' : undefined}
            aria-pressed={marcada}
            title={rotuloAlinhamento(c)}
            aria-label={rotuloAlinhamento(c)}
            data-alinhar={`${c.h}-${c.v}`}
            onClick={() => {
              escolher(c)
              fechar()
            }}
          >
            <span className="alinhar-ponto" />
          </button>
        )
      })}
    </div>
  )
}
