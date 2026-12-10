// Pecas comuns das janelas Juntar e Celular (F15a, molde do pedido 7): o cabecalho com icone, titulo e "x", e
// o Esc que fecha. Estilo em estilos/juntar.css (.cabeca-janela*).
import { useEffect } from 'react'
import { Icone } from '../componentes/Icone'
import type { NomeIcone } from '../componentes/icones'
import '../estilos/juntar.css'

/** Icone de 16px a esquerda, titulo de 17px e o "x" cinza, sem borda, a direita. */
export function CabecaJanela(p: { icone: NomeIcone; titulo: string; aoFechar(): void }): React.JSX.Element {
  return (
    <header className="cabeca-janela">
      <Icone nome={p.icone} tamanho={16} />
      <h2 className="janela-titulo" title={p.titulo}>
        {p.titulo}
      </h2>
      <button type="button" className="cabeca-janela-x" aria-label="Fechar" onClick={p.aoFechar}>
        <Icone nome="x" tamanho={16} />
      </button>
    </header>
  )
}

/** Esc chama `aoEsc` enquanto a janela esta na tela. */
export function useEsc(aoEsc: () => void): void {
  useEffect(() => {
    const tecla = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      aoEsc()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [aoEsc])
}
