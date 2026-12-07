// Barra vertical na borda esquerda da lousa (0.4.19): modo, criar bloco, templates, desfazer.
// Cria no centro da vista, pelo mesmo caminho do Ctrl+K (pedirNovoBloco / pedirTemplates).
import { Panel } from '@xyflow/react'
import { Fragment, type JSX } from 'react'
import '../../estilos/barra-ferramentas.css'
import { pedirNovoBloco, pedirTemplates } from '../foco'
import type { ModoLousa } from '../modoLousa'
import { criaBloco, ferramentaAtiva, GRUPOS, type IdFerramenta } from './ferramentas'
import { IconeFerramenta } from './IconesBarra'

interface Props {
  modo: ModoLousa
  aoMudarModo(modo: ModoLousa): void
  aoDesfazer(): void
  aoRefazer(): void
}

export function BarraFerramentas({ modo, aoMudarModo, aoDesfazer, aoRefazer }: Props): JSX.Element {
  const agir = (id: IdFerramenta): void => {
    if (id === 'selecionar' || id === 'mover') aoMudarModo(id)
    else if (criaBloco(id)) pedirNovoBloco(id)
    else if (id === 'templates') pedirTemplates()
    else if (id === 'desfazer') aoDesfazer()
    else aoRefazer()
  }
  return (
    <Panel position="center-left" className="barra-ferramentas" role="toolbar" aria-orientation="vertical" aria-label="Ferramentas da lousa">
      {GRUPOS.map((grupo, i) => (
        <Fragment key={grupo[0]?.id}>
          {i > 0 && <span className="barra-ferramentas-traco" aria-hidden="true" />}
          {grupo.map((f) => {
            const ativa = ferramentaAtiva(f.id, modo)
            return (
              <button
                key={f.id}
                type="button"
                className={`barra-ferramentas-botao${ativa ? ' ativa' : ''}`}
                data-ferramenta={f.id}
                aria-pressed={f.id === 'selecionar' || f.id === 'mover' ? ativa : undefined}
                aria-label={f.titulo}
                data-dica={f.titulo}
                // o clique nao tira o foco da lousa: as teclas (V, Ctrl+Z) seguem valendo depois
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => agir(f.id)}
              >
                <IconeFerramenta id={f.id} />
              </button>
            )
          })}
        </Fragment>
      ))}
    </Panel>
  )
}
