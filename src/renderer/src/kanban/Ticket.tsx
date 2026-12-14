// O ticket do kanban ao vivo (Fatia 47): canhoto com o numero e a sigla da etapa, picote, corpo com o avatar da skill
// (ou do agente), o titulo, "skill . o que faz" e o cronometro, e uma haste com presilha que o prende ao trilho.
// A posicao e o tamanho chegam em variaveis CSS (--x, --y, --w, --h) e o CSS anima; a cara so troca quando ele chega
// na etapa nova (useViagens). Estilo: estilos/kanban-ticket.css.
import type { CSSProperties } from 'react'
import { Icone } from '../componentes/Icone'
import type { IndiceEtapa } from '../../../shared/ipcKanban'
import type { TicketKanban } from './dados'
import { ETAPA_BLOQUEADO, ETAPA_CONCLUIDO, etapaDe, trabalhando } from './etapas'
import type { PosTicket } from './layout'
import { corDoAgente, fmt, fmtLongo, iconeDaSkill, linhaDoTicket, terceiraLinha, totalDoCard } from './modelo'
import type { Viagem } from './useViagens'

export interface PropsTicket {
  t: TicketKanban
  pos: PosTicket
  viagem: Viagem
  agora: number
  max: boolean
  varios: boolean
  /** "Ver no terminal": foca o quadro do terminal que pede. */
  aoVerNoTerminal(quadroId: string): void
}

/** O cronometro: andando conta desde que o card nasceu; concluido mostra o total (ou so o check, tempo desconhecido). */
export function tempoDoTicket(t: TicketKanban, etapaVisivel: number, agora: number): string {
  if (etapaVisivel !== ETAPA_CONCLUIDO) return fmt((agora - t.card.nasceu) / 1000)
  const total = totalDoCard(t.card, agora)
  return total === null ? '✓' : `✓ ${fmtLongo(total)}`
}

/** As classes CSS do ticket: a etapa visivel, e os estados (alerta, pilha, trabalhando, andando, carimbo). */
export function classesDoTicket(t: TicketKanban, viagem: Viagem, max: boolean): string {
  return [
    'kv-tk',
    `s-${etapaDe(viagem.vis).k}`,
    t.alerta && 's-alerta',
    t.fase === 'pilha' && !max && 's-pilha',
    trabalhando(viagem.vis) && !t.alerta && 'trab',
    viagem.anda && 'anda',
    viagem.par !== null && `p${viagem.par}`,
  ]
    .filter(Boolean)
    .join(' ')
}

function estiloDoTicket(t: TicketKanban, pos: PosTicket, vis: IndiceEtapa): CSSProperties {
  return {
    '--x': `${pos.x}px`,
    '--y': `${pos.y}px`,
    '--w': `${pos.w}px`,
    '--h': `${pos.h}px`,
    '--exw': `${pos.exw}px`,
    '--exx': `${pos.exx}px`,
    '--ec': `var(${etapaDe(t.etapa).cor})`,
    '--ev': `var(${t.alerta ? '--esp' : etapaDe(vis).cor})`,
    '--ag': `var(${corDoAgente(t.agente)})`,
  } as CSSProperties
}

export function Ticket({ t, pos, viagem, agora, max, varios, aoVerNoTerminal }: PropsTicket): React.JSX.Element {
  const { card, alerta } = t
  const e = etapaDe(viagem.vis)
  const motivo = viagem.vis === ETAPA_BLOQUEADO ? (card.motivo ?? 'Aguardando decisão') : null
  return (
    <div
      className={classesDoTicket(t, viagem, max)}
      style={estiloDoTicket(t, pos, viagem.vis)}
      title={`#${card.num} ${card.tarefa}\n${card.skill ?? 'sem skill'} · ${card.nome}\n${e.longo}`}
    >
      <div className="kv-tkf">
        <div className="kv-tkc">
          <div className="kv-can">
            <b className="kv-num">#{card.num}</b>
            <span className="kv-sino">
              <Icone nome="sino" tamanho={15} />
            </span>
            <span className="kv-et">{alerta ? 'PEDE' : e.sigla}</span>
          </div>
          <div className="kv-cor">
            <span className="kv-av">
              <Icone nome={iconeDaSkill(card.skill)} tamanho={15} />
            </span>
            <b className="kv-t1">{card.tarefa}</b>
            <span className="kv-tm">{tempoDoTicket(t, viagem.vis, agora)}</span>
            <span className="kv-t2">{linhaDoTicket(card, viagem.vis)}</span>
            <span className="kv-t3">{terceiraLinha(card, varios)}</span>
          </div>
        </div>
        <span className="kv-haste" />
      </div>
      <div className="kv-extra">
        {alerta && (
          <>
            <span className="kv-ex-txt">
              <Icone nome="sino" tamanho={14} />
              <span>{alerta.texto}</span>
            </span>
            <button className="kv-ex-bt nodrag" onClick={() => aoVerNoTerminal(alerta.quadroId)}>
              Ver no terminal
            </button>
          </>
        )}
        {!alerta && motivo && (
          <span className="kv-ex-txt">
            <Icone nome="parar" tamanho={14} />
            <span>{motivo}</span>
          </span>
        )}
      </div>
    </div>
  )
}
