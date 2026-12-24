import { BaseEdge, EdgeLabelRenderer, useStore, type EdgeProps } from '@xyflow/react'
import { memo, useRef, useState, type CSSProperties, type JSX } from 'react'
import type { Conector, Ponta } from '../../../../shared/blocos'
import '../../estilos/setas.css'
import { corDoConector, type ArestaConector, type Tamanho } from './arestasConectores'
import { useArrastarSeta, type Alca } from './arrastarSeta'
import { tracar, type PontaNaTela, type Ponto } from './caminho'

const GROSSURA: Record<NonNullable<Conector['espessura']>, number> = { fina: 1.25, media: 2, grossa: 4 }

/** A ponta como esta no documento: o React Flow da o centro do no; o tamanho vem no `data`. */
function naTela(p: Ponta, cx: number, cy: number, t: Tamanho): PontaNaTela {
  const caixa = { cx, cy, largura: t.largura, altura: t.altura }
  if (p.tipo === 'livre') return { caixa: { cx: p.x, cy: p.y, largura: 0, altura: 0 }, livre: true }
  return { caixa, ...(p.lado ? { lado: p.lado, ...(p.em === undefined ? {} : { em: p.em }) } : {}), ...(t.forma ? { forma: t.forma } : {}) }
}

const NOME: Record<'de' | 'para' | 'meio', string> = {
  de: 'Puxe o começo da seta para outro lugar',
  para: 'Puxe a ponta da seta para outro lugar',
  meio: 'Puxe para curvar; perto da reta, ela endireita',
}

/** As tres alcas da seta escolhida, do mesmo tamanho na tela em qualquer zoom. */
function Alcas(p: { s: Ponto; t: Ponto; meio: Ponto; comRotulo: boolean; puxando: Alca | null; alca(q: Alca): object }): JSX.Element {
  const zoom = useStore((s) => s.transform[2])
  const lugar = (q: Ponto, desce = 0): CSSProperties => ({ transform: `translate(${q.x}px, ${q.y + desce / zoom}px) translate(-50%, -50%) scale(${1 / zoom})` })
  return (
    <>
      {(['de', 'para', 'meio'] as const).map((q) => (
        <div
          key={q}
          className={`alca-seta alca-seta-${q} nodrag nopan${p.puxando ? ' puxando' : ''}`}
          data-alca-seta={q}
          title={NOME[q]}
          // com rotulo no meio, a alca de curvar desce para nao cobrir o texto
          style={lugar(q === 'de' ? p.s : q === 'para' ? p.t : p.meio, q === 'meio' && p.comRotulo ? 22 : 0)}
          {...p.alca(q)}
        />
      ))}
    </>
  )
}

/**
 * Conector entre blocos, ou de um bloco a um quadro (T39.3), ou solto na lousa (Fatia 49). O React Flow entrega o
 * centro de cada no; a linha e cortada na borda. Escolhida, a seta mostra as alcas: as pontas religam, o meio curva.
 */
function ConectorEdgeBase({ id, data, sourceX, sourceY, targetX, targetY, selected, markerStart, markerEnd }: EdgeProps<ArestaConector>): JSX.Element | null {
  if (!data) return null
  const { conector, contexto, acoes } = data
  const de = naTela(conector.de, sourceX, sourceY, data.de)
  const para = naTela(conector.para, targetX, targetY, data.para)
  return <Seta {...{ id, conector, contexto, acoes, de, para, selected: !!selected, markerStart, markerEnd }} />
}

interface PropsSeta extends Pick<EdgeProps, 'id' | 'markerStart' | 'markerEnd'> {
  conector: Conector
  contexto: boolean
  acoes: NonNullable<ArestaConector['data']>['acoes']
  de: PontaNaTela
  para: PontaNaTela
  selected: boolean
}

const SOME_MS = 350

/** O "+" aparece com o mouse na linha e espera um instante depois que ele sai, para dar tempo de chegar nele. */
function useMouseNaSeta(): { perto: boolean; mouse: { onMouseEnter(): void; onMouseLeave(): void } } {
  const [perto, setPerto] = useState(false)
  const relogio = useRef<number | undefined>(undefined)
  const [mouse] = useState(() => ({
    onMouseEnter: () => {
      window.clearTimeout(relogio.current)
      setPerto(true)
    },
    onMouseLeave: () => {
      relogio.current = window.setTimeout(() => setPerto(false), SOME_MS)
    },
  }))
  return { perto, mouse }
}

function Seta({ id, conector, contexto, acoes, de, para, selected, markerStart, markerEnd }: PropsSeta): JSX.Element {
  const { arrasto, alca } = useArrastarSeta({ conector, de, para, acoes })
  const dobra = arrasto ? arrasto.dobra : conector.dobra
  const forma = { estilo: conector.estilo, ...(dobra ? { dobra } : {}) }
  const { d, s, t, meio } = tracar(forma, arrasto?.de ?? de, arrasto?.para ?? para)
  const { perto, mouse } = useMouseNaSeta()
  const comMais = perto && !selected && !!acoes && conector.de.tipo === 'bloco' && conector.para.tipo === 'bloco'
  const rotulo = conector.rotulo ?? (contexto ? 'contexto' : '')
  const grossura = GROSSURA[conector.espessura ?? 'media']
  // selecionada, a linha guarda a cor dela (a troca de cor no menu aparece na hora) e ganha um brilho em volta
  const estilo = {
    stroke: corDoConector(conector, contexto),
    strokeWidth: selected ? grossura + 1 : grossura,
    strokeDasharray: conector.traco === 'tracejado' ? `${3 * grossura} ${2.5 * grossura}` : conector.traco === 'pontilhado' ? `0.1 ${2.6 * grossura}` : undefined,
    strokeLinecap: conector.traco === 'pontilhado' ? ('round' as const) : undefined,
    filter: selected ? 'drop-shadow(0 0 3px var(--marca))' : undefined,
  }
  return (
    <>
      <g {...mouse}>
        <BaseEdge id={id} path={d} style={estilo} markerStart={markerStart} markerEnd={markerEnd} interactionWidth={16} />
      </g>
      {/* solta nas duas pontas: a linha inteira se arrasta */}
      {de.livre && para.livre && <path className="seta-inteira nodrag nopan" d={d} data-alca-seta="tudo" {...alca('tudo')} />}
      {(rotulo || selected || comMais) && (
        <EdgeLabelRenderer>
          {rotulo && (
            <div
              className={`rotulo-conector nodrag nopan${contexto ? ' contexto' : ''}${conector.letra ? ` letra-${conector.letra}` : ''}`}
              data-conector={id}
              style={{ transform: `translate(-50%, -50%) translate(${meio.x}px, ${meio.y}px)` }}
            >
              {rotulo}
            </div>
          )}
          {comMais && (
            <button
              type="button"
              className="mais-na-seta nodrag nopan"
              title="Encaixar um bloco aqui"
              aria-label="Encaixar um bloco aqui"
              // com rotulo no meio, o "+" sobe para nao cobrir o texto
              style={{ transform: `translate(${meio.x}px, ${meio.y}px) translate(-50%, -50%) scale(var(--contra-zoom, 1))${rotulo ? ' translateY(-26px)' : ''}` }}
              {...mouse}
              onClick={(e) => {
                e.stopPropagation()
                acoes?.inserir(id)
              }}
            >
              +
            </button>
          )}
          {selected && acoes && (
            <Alcas {...{ s, t, meio, alca }} comRotulo={!!rotulo} puxando={arrasto?.alca ?? null} />
          )}
        </EdgeLabelRenderer>
      )}
    </>
  )
}

export const ConectorEdge = memo(ConectorEdgeBase)
