// Barra vertical na borda esquerda da lousa (0.4.19, F8a): dois blocos brancos (foto inicio.png). Em cima, os tres
// botoes que abrem as gavetas da lateral (quadros, historico, arquivos); embaixo, modo, criar bloco, templates,
// desfazer. Os botoes de criar armam a ferramenta (0.4.20): o bloco nasce onde e do tamanho que se desenhar.
import { Panel } from '@xyflow/react'
import { Fragment, type JSX } from 'react'
import '../../estilos/barra-ferramentas.css'
import { alternarGaveta } from '../../lateral/gaveta'
import { useGaveta } from '../../lateral/useGaveta'
import { pedirTemplates, type TipoBlocoNovo } from '../foco'
import type { ModoLousa } from '../modoLousa'
import { BOTOES_GAVETA, criaBloco, ferramentaAtiva, GRUPOS, type IdFerramenta } from './ferramentas'
import { IconeFerramenta, IconeGaveta } from './IconesBarra'

interface Props {
  modo: ModoLousa
  aoMudarModo(modo: ModoLousa): void
  armada: TipoBlocoNovo | null
  aoArmar(tipo: TipoBlocoNovo): void
  aoDesfazer(): void
  aoRefazer(): void
}

// o clique nao tira o foco da lousa: as teclas (V, Ctrl+Z) seguem valendo depois
const naoTirarFoco = (e: React.MouseEvent): void => e.preventDefault()

function BotoesDeGaveta(): JSX.Element {
  const aberta = useGaveta()
  return (
    <div className="barra-ferramentas-bloco barra-gavetas" role="group" aria-label="Gavetas">
      {BOTOES_GAVETA.map(({ gaveta, titulo }) => (
        <button
          key={gaveta}
          type="button"
          className={`barra-gaveta-botao${aberta === gaveta ? ' aberta' : ''}`}
          data-gaveta-botao={gaveta}
          aria-pressed={aberta === gaveta}
          aria-label={titulo}
          data-dica={titulo}
          onMouseDown={naoTirarFoco}
          onClick={() => alternarGaveta(gaveta)}
        >
          <IconeGaveta gaveta={gaveta} />
        </button>
      ))}
    </div>
  )
}

export function BarraFerramentas({ modo, aoMudarModo, armada, aoArmar, aoDesfazer, aoRefazer }: Props): JSX.Element {
  const agir = (id: IdFerramenta): void => {
    if (id === 'selecionar' || id === 'mover') aoMudarModo(id)
    else if (criaBloco(id)) aoArmar(id)
    else if (id === 'templates') pedirTemplates()
    else if (id === 'desfazer') aoDesfazer()
    else aoRefazer()
  }
  return (
    <Panel position="top-left" className="barra-ferramentas" role="toolbar" aria-orientation="vertical" aria-label="Ferramentas da lousa">
      <BotoesDeGaveta />
      <div className="barra-ferramentas-bloco">
        {GRUPOS.map((grupo, i) => (
          <Fragment key={grupo[0]?.id}>
            {i > 0 && <span className="barra-ferramentas-traco" aria-hidden="true" />}
            {grupo.map((f) => {
              const ativa = ferramentaAtiva(f.id, modo, armada)
              return (
                <button
                  key={f.id}
                  type="button"
                  className={`barra-ferramentas-botao${ativa ? ' ativa' : ''}`}
                  data-ferramenta={f.id}
                  aria-pressed={f.id === 'selecionar' || f.id === 'mover' || criaBloco(f.id) ? ativa : undefined}
                  aria-label={f.titulo}
                  data-dica={f.titulo}
                  onMouseDown={naoTirarFoco}
                  onClick={() => agir(f.id)}
                >
                  <IconeFerramenta id={f.id} />
                </button>
              )
            })}
          </Fragment>
        ))}
      </div>
    </Panel>
  )
}
