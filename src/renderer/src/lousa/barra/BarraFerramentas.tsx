// Barra vertical na borda esquerda da lousa (0.4.19, F8a): dois blocos brancos (foto inicio.png). Em cima, os tres
// botoes que abrem as gavetas da lateral (quadros, historico, arquivos); embaixo, modo, criar bloco, templates,
// desfazer. Os botoes de criar armam a ferramenta (0.4.20): o bloco nasce onde e do tamanho que se desenhar.
// O da forma (T43.2) abre antes uma caixa com as 7 formas; escolher uma arma a ferramenta com ela.
import { Panel } from '@xyflow/react'
import { Fragment, useCallback, useState, type JSX } from 'react'
import { useNaTela } from '../../ambiente/ambiente'
import '../../estilos/barra-ferramentas.css'
import { alternarGaveta } from '../../lateral/gaveta'
import { useGaveta } from '../../lateral/useGaveta'
import { pedirTemplates, type FerramentaDeDesenho } from '../foco'
import type { ModoLousa } from '../modoLousa'
import type { TipoForma } from '../../../../shared/blocos'
import { janela } from '../esquema/janelas'
import { EscolhaForma } from './EscolhaForma'
import { escolherForma, useUltimaForma } from './formaArmada'
import { BOTOES_GAVETA, criaBloco, ferramentaAtiva, GRUPOS, type Ferramenta, type IdFerramenta } from './ferramentas'
import { IconeFerramenta, IconeGaveta } from './IconesBarra'

interface Props {
  modo: ModoLousa
  aoMudarModo(modo: ModoLousa): void
  armada: FerramentaDeDesenho | null
  aoArmar(tipo: FerramentaDeDesenho): void
  aoNovoQuadro(): void
  aoDesfazer(): void
  aoRefazer(): void
}

type NaTela = ReturnType<typeof useNaTela>

// o clique nao tira o foco da lousa: as teclas (V, Ctrl+Z) seguem valendo depois
const naoTirarFoco = (e: React.MouseEvent): void => e.preventDefault()

function BotoesDeGaveta({ naTela }: { naTela: NaTela }): JSX.Element | null {
  const aberta = useGaveta()
  const botoes = BOTOES_GAVETA.filter((b) => naTela(`gaveta-${b.gaveta}`))
  if (botoes.length === 0) return null
  return (
    <div className="barra-ferramentas-bloco barra-gavetas" role="group" aria-label="Gavetas">
      {botoes.map(({ gaveta, titulo }) => (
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

interface PropsBotao {
  f: Ferramenta
  ativa: boolean
  /** So o botao da forma: a caixa de escolha esta aberta. */
  aberto?: boolean
  forma?: TipoForma | null
  aoClicar(): void
}

function Botao({ f, ativa, aberto, forma, aoClicar }: PropsBotao): JSX.Element {
  return (
    <button
      type="button"
      className={`barra-ferramentas-botao${ativa ? ' ativa' : ''}`}
      data-ferramenta={f.id}
      data-forma-atual={f.id === 'forma' ? (forma ?? undefined) : undefined}
      aria-pressed={f.id === 'selecionar' || f.id === 'mover' || criaBloco(f.id) ? ativa : undefined}
      aria-haspopup={f.id === 'forma' ? 'true' : undefined}
      aria-expanded={f.id === 'forma' ? !!aberto : undefined}
      aria-label={f.titulo}
      data-dica={f.titulo}
      onMouseDown={naoTirarFoco}
      onClick={aoClicar}
    >
      <IconeFerramenta id={f.id} forma={forma} />
    </button>
  )
}

export function BarraFerramentas({ modo, aoMudarModo, armada, aoArmar, aoNovoQuadro, aoDesfazer, aoRefazer }: Props): JSX.Element | null {
  const naTela = useNaTela()
  const grupos = GRUPOS.map((g) => g.filter((f) => naTela(f.id))).filter((g) => g.length > 0)
  const [escolhendo, setEscolhendo] = useState(false)
  const ultima = useUltimaForma()
  const fechar = useCallback(() => setEscolhendo(false), [])
  const escolher = (forma: TipoForma): void => {
    escolherForma(forma)
    setEscolhendo(false)
    if (armada !== 'forma') aoArmar('forma')
  }
  const agir = (id: IdFerramenta): void => {
    if (id === 'novo-quadro') aoNovoQuadro()
    else if (id === 'selecionar' || id === 'mover') aoMudarModo(id)
    // forma: nao arma direto (T43.2); com ela ja armada, o clique desarma como nos outros
    else if (id === 'forma') {
      if (armada === 'forma') aoArmar('forma')
      else setEscolhendo((v) => !v)
    } else if (criaBloco(id)) aoArmar(id)
    else if (id === 'templates') pedirTemplates()
    else if (id === 'desfazer') aoDesfazer()
    else if (id === 'refazer') aoRefazer()
    else janela.por({ qual: id === 'procurar' ? 'buscar' : id })
  }
  if (grupos.length === 0 && !BOTOES_GAVETA.some((b) => naTela(`gaveta-${b.gaveta}`))) return null
  return (
    <Panel position="top-left" className="barra-ferramentas" data-sobre-lousa role="toolbar" aria-orientation="vertical" aria-label="Ferramentas da lousa">
      <BotoesDeGaveta naTela={naTela} />
      {grupos.length > 0 && <div className="barra-ferramentas-bloco">
        {grupos.map((grupo, i) => (
          <Fragment key={grupo[0]?.id}>
            {i > 0 && <span className="barra-ferramentas-traco" aria-hidden="true" />}
            {grupo.map((f) => {
              const ativa = ferramentaAtiva(f.id, modo, armada)
              if (f.id !== 'forma') return <Botao key={f.id} f={f} ativa={ativa} aoClicar={() => agir(f.id)} />
              return (
                <div key={f.id} className="barra-forma-grupo">
                  <Botao f={f} ativa={ativa} aberto={escolhendo} forma={ultima} aoClicar={() => agir(f.id)} />
                  {escolhendo && <EscolhaForma atual={ultima} aoEscolher={escolher} aoFechar={fechar} />}
                </div>
              )
            })}
          </Fragment>
        ))}
      </div>}
    </Panel>
  )
}
