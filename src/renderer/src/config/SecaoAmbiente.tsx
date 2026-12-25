// Secao "Meu espaco" (Fatia 54): cada botao da tela liga e desliga sozinho, e a lousa muda na hora atras da janela.
import type { JSX } from 'react'
import { mostrarElementos, useAmbiente } from '../ambiente/ambiente'
import { escolherJeitoDaBarra, useJeitoDaBarra, type JeitoDaBarra } from '../ambiente/barra'
import { GRUPOS_DO_AMBIENTE, TODOS_OS_ELEMENTOS, type Elemento, type GrupoDeElementos } from '../ambiente/elementos'
import { Icone } from '../componentes/Icone'
import './config-ambiente.css'

function Peca({ e, ligada }: { e: Elemento; ligada: boolean }): JSX.Element {
  return (
    <button type="button" role="switch" aria-checked={ligada} className="ambiente-peca" data-elemento={e.id} onClick={() => mostrarElementos([e.id], !ligada)}>
      <span className="ambiente-icone">{e.id === 'zoom-valor' ? <b>%</b> : <Icone nome={e.icone} tamanho={18} />}</span>
      <span className="ambiente-nome">
        {e.nome}
        {e.nota && <small>{e.nota}</small>}
      </span>
      <span className="config-chave-trilho" aria-hidden="true">
        <span className="config-chave-bolinha" />
      </span>
    </button>
  )
}

function Grupo({ g, escondidos }: { g: GrupoDeElementos; escondidos: ReadonlySet<string> }): JSX.Element {
  const ids = g.elementos.map((e) => e.id)
  const naTela = ids.filter((id) => !escondidos.has(id)).length
  const todos = naTela === ids.length
  return (
    <section className="ambiente-grupo" aria-label={g.titulo}>
      <header>
        <h4>{g.titulo}</h4>
        <span className="config-dica">{naTela} de {ids.length}</span>
        <button type="button" className="ambiente-todos" onClick={() => mostrarElementos(ids, !todos)}>
          {todos ? 'Esconder todos' : 'Mostrar todos'}
        </button>
      </header>
      <div className="ambiente-pecas">
        {g.elementos.map((e) => <Peca key={e.id} e={e} ligada={!escondidos.has(e.id)} />)}
      </div>
    </section>
  )
}

const JEITOS: readonly { jeito: JeitoDaBarra; nome: string }[] = [
  { jeito: 'fixa', nome: 'Sempre à mostra' },
  { jeito: 'recolhe', nome: 'Recolhe sozinha' },
]

/** D113: a barra da esquerda fixa, ou uma setinha que abre quando o mouse encosta. */
function BarraDaEsquerda(): JSX.Element {
  const atual = useJeitoDaBarra()
  return (
    <div className="config-linha ambiente-barra">
      <div className="config-rotulo">
        <strong>Barra de ferramentas</strong>
        <small>{atual === 'recolhe' ? 'Fica só uma setinha na borda esquerda. Encoste o mouse nela para abrir.' : 'Fica sempre aberta na borda esquerda.'}</small>
      </div>
      <div className="config-segmentos" role="radiogroup" aria-label="Barra de ferramentas">
        {JEITOS.map(({ jeito, nome }) => (
          <button key={jeito} type="button" role="radio" aria-checked={atual === jeito} className="config-segmento" data-barra={jeito} onClick={() => escolherJeitoDaBarra(jeito)}>
            {nome}
          </button>
        ))}
      </div>
    </div>
  )
}

export function SecaoAmbiente(): JSX.Element {
  const { escondidos } = useAmbiente()
  return (
    <div className="ambiente">
      <div className="ambiente-topo">
        <p>
          <Icone nome="mapa" tamanho={18} />
          <span>O mapa fica sempre na tela. O <b>olho</b> nele deixa a tela limpa para apresentar; outro clique devolve o que você escolheu aqui.</span>
        </p>
        <button type="button" className="config-botao" disabled={escondidos.size === 0} onClick={() => mostrarElementos(TODOS_OS_ELEMENTOS, true)}>Mostrar tudo</button>
        <button type="button" className="config-botao" disabled={escondidos.size === TODOS_OS_ELEMENTOS.length} onClick={() => mostrarElementos(TODOS_OS_ELEMENTOS, false)}>Esconder tudo</button>
      </div>
      <BarraDaEsquerda />
      {GRUPOS_DO_AMBIENTE.map((g) => <Grupo key={g.titulo} g={g} escondidos={escondidos} />)}
      <p className="config-dica">Esconder tira só o botão: as teclas de atalho continuam valendo. Para voltar aqui de qualquer lugar: Ctrl+vírgula.</p>
    </div>
  )
}
