import type { ReactNode } from 'react'
import { Icone } from '../componentes/Icone'
import type { EstadoPasso } from './NovoRegras'

/** Um passo numerado do "Novo quadro": a bolinha a esquerda, o titulo e a escolha ao lado. */
export function PassoNovo(p: { n: number; estado: EstadoPasso; titulo: string; children: ReactNode }): React.JSX.Element {
  return (
    <section className={`novo-passo novo-passo-${p.estado}`} aria-label={p.titulo} data-passo={p.n}>
      <span className="novo-passo-n" aria-hidden="true">
        {p.estado === 'feito' ? <Icone nome="check" tamanho={13} traco={2.6} /> : p.n}
      </span>
      <div className="novo-passo-corpo">
        <b>{p.titulo}</b>
        {p.children}
      </div>
    </section>
  )
}
