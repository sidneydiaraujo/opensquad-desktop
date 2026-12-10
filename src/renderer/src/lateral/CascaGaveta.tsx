// A casca das tres gavetas (F8a, fotos gaveta-*.png): titulo, botao de recolher e o campo de busca. Alta, por
// cima da lousa, colada na barra vertical (posicao em estilos/historico.css). Fechada, continua montada: a
// arvore guarda o que estava aberto e o historico nao perde o que aconteceu enquanto estava escondido.
import { useId, type JSX, type ReactNode } from 'react'
import { Icone } from '../componentes/Icone'
import '../estilos/historico.css'
import { fixarGaveta, type Gaveta } from './gaveta'
import { useGavetaFixa } from './useGavetaFixa'

interface Props {
  nome: Gaveta
  /** Classe extra (`explorador`, `historico`): as provas e o CSS de cada conteudo se penduram nela. */
  classe?: string
  titulo: string
  /** Rotulo da gaveta para leitor de tela e para quem procura o elemento. */
  rotulo: string
  oculto: boolean
  aoRecolher(): void
  /** O campo de busca; sem `busca`, a gaveta nao tem campo. */
  busca?: { valor: string; dica: string; aoMudar(valor: string): void }
  /** Botoes extras ao lado do recolher (ex.: "Recolher pastas"). */
  acoes?: ReactNode
  children?: ReactNode
}

export function CascaGaveta({ nome, classe, titulo, rotulo, oculto, aoRecolher, busca, acoes, children }: Props): JSX.Element {
  const idBusca = useId()
  const fixa = useGavetaFixa()
  return (
    <aside className={`gaveta gaveta-${nome}${classe ? ` ${classe}` : ''}`} aria-label={rotulo} hidden={oculto} data-gaveta={nome} data-sobre-lousa>
      <header className="gaveta-topo">
        <b className="gaveta-titulo">{titulo}</b>
        {acoes}
        <button
          type="button"
          className="gaveta-alfinete"
          title={fixa ? 'Soltar' : 'Fixar aberta'}
          aria-label={fixa ? 'Soltar' : 'Fixar aberta'}
          aria-pressed={fixa}
          onClick={() => fixarGaveta(!fixa)}
        >
          <Icone nome="alfinete" tamanho={17} />
        </button>
        <button type="button" className="gaveta-recolher" title="Recolher a gaveta" aria-label="Recolher a gaveta" onClick={aoRecolher}>
          <Icone nome="recolhe" tamanho={18} />
        </button>
      </header>
      {busca && (
        <label className="gaveta-busca" htmlFor={idBusca}>
          <Icone nome="busca" tamanho={15} />
          <input
            id={idBusca}
            type="search"
            value={busca.valor}
            placeholder={busca.dica}
            aria-label={busca.dica}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => busca.aoMudar(e.target.value)}
            onKeyDown={(e) => {
              // Esc limpa o campo; sem texto, recolhe a gaveta
              if (e.key !== 'Escape') return
              e.stopPropagation()
              if (busca.valor === '') aoRecolher()
              else busca.aoMudar('')
            }}
          />
        </label>
      )}
      {children}
    </aside>
  )
}
