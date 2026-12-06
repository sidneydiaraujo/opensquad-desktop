// Painel "Templates" (F5, T41.3): busca, chips de categoria e a grade com a miniatura de cada um.
// Esc ou clique fora fecham; o foco volta para quem abriu (botao dos controles ou o Ctrl+K).
import { useEffect, useMemo, useRef, useState, type JSX } from 'react'
import { TEMPLATES } from '../../../../shared/templates'
import { CATEGORIAS, type Template } from '../../../../shared/templates/tipo'
import '../../estilos/templates.css'
import { filtrarTemplates, type Chip } from './filtro'
import { Miniatura } from './Miniatura'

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

  function aoTecla(e: React.KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.stopPropagation()
      aoFechar()
    } else if (e.key === 'Enter' && e.target === campo.current && lista[0]) {
      aoEscolher(lista[0])
    }
  }

  return (
    <div className="templates-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <div className="templates" role="dialog" aria-modal="true" aria-labelledby="templates-titulo" onKeyDown={aoTecla}>
        <header className="templates-topo">
          <h2 id="templates-titulo">Templates</h2>
          <input
            ref={campo}
            className="templates-busca"
            type="search"
            placeholder="Buscar template"
            aria-label="Buscar template"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </header>
        <div className="templates-chips" role="group" aria-label="Categoria">
          {CHIPS.map((c) => (
            <button key={c.id} type="button" className="templates-chip" aria-pressed={chip === c.id} onClick={() => setChip(c.id)}>
              {c.nome}
            </button>
          ))}
        </div>
        {lista.length === 0 ? (
          <p className="templates-nada" role="status">
            Nenhum template com “{busca.trim()}”
          </p>
        ) : (
          <ul className="templates-grade">
            {lista.map((t) => (
              <li key={t.id}>
                <button type="button" className="templates-cartao" onClick={() => aoEscolher(t)}>
                  <Miniatura template={t} />
                  <span className="templates-nome">{t.nome}</span>
                  <span className="templates-resumo">{t.resumo}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
