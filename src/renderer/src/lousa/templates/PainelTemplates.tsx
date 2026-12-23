// Painel "Templates" (F5, T41.3; visual da foto templates.png, F14b): chips de categoria com a busca ao lado e a
// grade de 4 colunas com o cartao de cada um.
// Esc ou clique fora fecham; o foco volta para quem abriu (botao dos controles ou o Ctrl+K).
import { useEffect, useMemo, useRef, useState, type JSX } from 'react'
import { TEMPLATES } from '../../../../shared/templates'
import { CATEGORIAS, type Template } from '../../../../shared/templates/tipo'
import { Icone } from '../../componentes/Icone'
import '../../estilos/templates.css'
import { useEsc } from '../PecasJanela'
import { CartaoTemplate } from './CartaoTemplate'
import { filtrarTemplates, type Chip } from './filtro'

const CHIPS: ReadonlyArray<{ id: Chip; nome: string }> = [{ id: 'todos', nome: 'Todos' }, ...CATEGORIAS]

interface Props {
  aoEscolher(template: Template): void
  aoFechar(): void
}

/** Guarda quem tinha o foco ao abrir e devolve ao fechar. */
function useFocoDeVolta(): void {
  useEffect(() => {
    const antes = document.activeElement
    return () => {
      if (antes instanceof HTMLElement && antes.isConnected) antes.focus()
    }
  }, [])
}

export function PainelTemplates({ aoEscolher, aoFechar }: Props): JSX.Element {
  const [busca, setBusca] = useState('')
  const [chip, setChip] = useState<Chip>('todos')
  const campo = useRef<HTMLInputElement>(null)
  const lista = useMemo(() => filtrarTemplates(TEMPLATES, busca, chip), [busca, chip])
  useFocoDeVolta()
  useEffect(() => campo.current?.focus(), [])
  // na janela, nao no painel: com o cursor em outro lugar o Esc tambem fecha
  useEsc(aoFechar)

  function aoTecla(e: React.KeyboardEvent): void {
    if (e.key === 'Enter' && e.target === campo.current && lista[0]) {
      aoEscolher(lista[0])
    }
  }

  return (
    <div className="templates-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <div className="templates" role="dialog" aria-modal="true" aria-labelledby="templates-titulo" onKeyDown={aoTecla}>
        <header className="templates-topo">
          <h2 id="templates-titulo">
            <Icone nome="tpl" tamanho={18} />
            Templates
          </h2>
          <button type="button" className="templates-fechar" aria-label="Fechar" onClick={aoFechar}>
            <Icone nome="x" tamanho={16} />
          </button>
        </header>
        <div className="templates-filtros">
          <div className="templates-chips" role="group" aria-label="Categoria">
            {CHIPS.map((c) => (
              <button key={c.id} type="button" className="templates-chip" aria-pressed={chip === c.id} onClick={() => setChip(c.id)}>
                {c.nome}
              </button>
            ))}
          </div>
          <input
            ref={campo}
            className="templates-busca"
            type="search"
            placeholder="Buscar template"
            aria-label="Buscar template"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        {lista.length === 0 ? (
          <p className="templates-nada" role="status">
            Nenhum template com “{busca.trim()}”
          </p>
        ) : (
          <ul className="templates-grade">
            {lista.map((t) => (
              <li key={t.id}>
                <CartaoTemplate template={t} aoEscolher={aoEscolher} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
