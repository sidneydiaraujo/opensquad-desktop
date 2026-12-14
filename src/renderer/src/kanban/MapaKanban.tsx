// O mapa da etiqueta do kanban ao vivo (Fatia 47): a regua de estacoes, um trilho por card (so fora do maximizado), os
// tickets e, no maximizado, o botao "Ver os N concluidos". Escondido (altura 0) quando minimizada ou com a lista aberta.
import type { CSSProperties } from 'react'
import type { DadosKanban } from './dados'
import { ETAPA_BLOQUEADO, etapaDe } from './etapas'
import { estadoDasEstacoes, trechoAceso, type Geometria } from './layout'
import type { Modo } from './modelo'
import { Regua } from './Regua'
import { Ticket } from './Ticket'
import type { Viagem } from './useViagens'
import { corDoAgente } from './modelo'

interface Props {
  dados: DadosKanban
  g: Geometria
  modo: Modo
  agora: number
  viagem: (num: number, etapa: DadosKanban['tickets'][number]['etapa']) => Viagem
  /** Escondido para o teclado e o leitor de tela (minimizada ou com a lista aberta). */
  escondido: boolean
  pilhaBate: boolean
  listaAberta: boolean
  aoAbrirLista(): void
  aoVerNoTerminal(quadroId: string): void
}

export function MapaKanban(p: Props): React.JSX.Element {
  const { dados, g, modo } = p
  const max = modo === 'max'
  const estados = estadoDasEstacoes(dados.entradas, dados.focoEtapa, max)
  return (
    <div
      className="kv-corpo"
      style={{ '--mh': `${g.mh}px` } as CSSProperties}
      inert={p.escondido}
      aria-hidden={p.escondido || undefined}
    >
      <div className="kv-mapa" data-max={max || undefined}>
        <Regua
          g={g}
          estados={estados}
          max={max}
          concluidos={dados.concluidos.length}
          focoEtapa={dados.focoEtapa}
          aceso={trechoAceso(g, dados.focoEtapa)}
          pilhaBate={p.pilhaBate}
          listaAberta={p.listaAberta}
          aoAbrirLista={p.aoAbrirLista}
        />
        <div className="kv-trilhos">
          {!max &&
            dados.tickets
              .filter((t) => t.fase !== 'pilha')
              .map((t) => {
                const pos = g.tickets.get(t.card.num)
                if (!pos) return null
                return (
                  <div
                    key={t.card.num}
                    className={`kv-trilho${t.etapa === ETAPA_BLOQUEADO ? ' bloq' : ''}`}
                    style={
                      {
                        '--ty': `${pos.ty}px`,
                        '--tw': `${pos.tw}px`,
                        '--ec': `var(${etapaDe(t.etapa).cor})`,
                        '--ag': `var(${corDoAgente(t.agente)})`,
                      } as CSSProperties
                    }
                  >
                    <i className="kv-trecho" />
                  </div>
                )
              })}
        </div>
        <div className="kv-cartoes">
          {dados.tickets.map((t) => {
            const pos = g.tickets.get(t.card.num)
            if (!pos) return null
            return (
              <Ticket
                key={t.card.num}
                t={t}
                pos={pos}
                viagem={p.viagem(t.card.num, t.etapa)}
                agora={p.agora}
                max={max}
                varios={dados.varios}
                aoVerNoTerminal={p.aoVerNoTerminal}
              />
            )
          })}
        </div>
        <button
          className={`kv-mais${g.mais.on ? ' on' : ''}`}
          style={{ '--x': `${g.mais.x}px`, '--y': `${g.mais.y}px`, '--w': `${g.mais.w}px` } as CSSProperties}
          tabIndex={g.mais.on ? 0 : -1}
          onClick={p.aoAbrirLista}
        >
          Ver os {dados.concluidos.length} concluídos
        </button>
      </div>
    </div>
  )
}
