// Mini caixa com as formas, ao lado do botao "forma" da barra (T43.2): escolher uma arma a ferramenta com ela.
// Esc ou clicar fora fecha sem armar. O desenho de cada forma e o mesmo do bloco (IconeForma).
import { useEffect, useRef, type JSX } from 'react'
import { FORMAS, type TipoForma } from '../../../../shared/blocos'
import { IconeForma } from '../blocos/BarraPecas'
import { NOME_FORMA } from '../blocos/barra'

interface Props {
  /** A ultima forma usada (marcada), ou null se ainda nao se escolheu nenhuma. */
  atual: TipoForma | null
  aoEscolher(forma: TipoForma): void
  aoFechar(): void
}

export function EscolhaForma({ atual, aoEscolher, aoFechar }: Props): JSX.Element {
  const raiz = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // o grupo (botao + caixa) e a area "dentro": clicar no botao de novo e quem fecha, nao o clique fora
    const grupo = raiz.current?.parentElement
    const fora = (e: PointerEvent): void => {
      if (e.target instanceof Node && grupo?.contains(e.target)) return
      aoFechar()
    }
    const tecla = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      // o Esc e so da caixa: nao chega a lousa nem arma nada
      e.preventDefault()
      e.stopPropagation()
      aoFechar()
    }
    document.addEventListener('pointerdown', fora, true)
    window.addEventListener('keydown', tecla, true)
    return () => {
      document.removeEventListener('pointerdown', fora, true)
      window.removeEventListener('keydown', tecla, true)
    }
  }, [aoFechar])

  return (
    <div ref={raiz} className="escolha-forma nodrag nopan" role="group" aria-label="Escolher a forma">
      {FORMAS.map((f) => (
        <button
          key={f}
          type="button"
          className={`escolha-forma-item${f === atual ? ' atual' : ''}`}
          data-forma={f}
          aria-pressed={f === atual}
          aria-label={NOME_FORMA[f]}
          title={NOME_FORMA[f]}
          // o clique nao tira o foco da lousa
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => aoEscolher(f)}
        >
          <IconeForma forma={f} tamanho={30} />
        </button>
      ))}
    </div>
  )
}
