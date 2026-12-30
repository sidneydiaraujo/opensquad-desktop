import type { JSX } from 'react'
import { Icone } from '../../componentes/Icone'
import type { NomeIcone } from '../../componentes/icones'
import '../../estilos/menu-conector.css'

/** Uma escolha de um segmento: o nome (title e, nos icones, texto so para leitor de tela) e o desenho opcional. */
export interface Escolha<T extends string> {
  valor: T
  nome: string
  /** Texto na pilula; sem ele o botao mostra so o icone. */
  texto?: string
  icone?: NomeIcone
  desenho?: JSX.Element
}

/** Linha do menu como na foto: rotulo cinza a esquerda e, a direita, as escolhas numa pilula cinza (a atual em branco).
 * `atual` null: a selecao tem valores diferentes e nenhuma escolha fica marcada. */
export function Linha<T extends string>(p: { rotulo: string; grupo: string; escolhas: ReadonlyArray<Escolha<T>>; atual: T | null; escolher(v: T): void }) {
  return (
    <div className="menu-conector-grupo" role="group" aria-label={p.grupo}>
      <span className="menu-conector-nome">{p.rotulo}</span>
      <span className="menu-conector-fila">
        {p.escolhas.map((o) => (
          <button
            key={o.valor}
            type="button"
            role="menuitemradio"
            aria-checked={o.valor === p.atual}
            title={o.nome}
            className={`menu-conector-opcao${o.valor === p.atual ? ' atual' : ''}${o.icone || o.desenho ? ' so-icone' : ''}`}
            onClick={() => p.escolher(o.valor)}
          >
            {o.icone && <Icone nome={o.icone} tamanho={16} />}
            {o.desenho}
            {o.icone || o.desenho ? <span className="menu-conector-so-leitor">{o.nome}</span> : o.texto ?? o.nome}
          </button>
        ))}
      </span>
    </div>
  )
}
