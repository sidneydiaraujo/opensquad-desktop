// A lista de concluidos (Fatia 47): abre dentro da propria etiqueta, no lugar do mapa. Cada linha tem o avatar da skill,
// o titulo, "skill . agente", a barra empilhada com o tempo de cada etapa (cores das etapas) com a legenda em numeros,
// o tempo total, o numero do ticket e a hora em que concluiu. Sem as etapas (o main nao viu o card andar), o tempo e
// "—". Fecha pelo botao Voltar, pelo Esc (tratado na etiqueta) ou pelo botao que abriu; o foco volta para ele.
import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import type { CardVivo } from '../../../shared/ipcKanban'
import { Icone } from '../componentes/Icone'
import { ETAPAS } from './etapas'
import {
  corDoAgente,
  fmt,
  fmtLongo,
  horaDoRelogio,
  iconeDaSkill,
  indiceDoAgente,
  temposPorEtapa,
  totalDoCard,
} from './modelo'

/** Altura maxima da lista antes de rolar. */
const MAX_LISTA = 372
const TOPO = 46

interface PropsLista {
  cards: CardVivo[]
  agentes: string[]
  aberta: boolean
  voltarRef: RefObject<HTMLButtonElement | null>
  aoFechar(): void
}

function Linha({ card, agentes, i }: { card: CardVivo; agentes: string[]; i: number }): React.JSX.Element {
  const [em, setEm] = useState<number | null>(null)
  const total = totalDoCard(card, card.fim ?? 0)
  const tempos = temposPorEtapa(card, card.fim ?? 0)
  const fatias = tempos.map((d, k) => ({ k, d })).filter((f) => f.d >= 1) // etapa menor que 1 s nao entra na barra
  const soma = tempos.reduce((a, b) => a + b, 0) || 1
  const classe = (k: number): string => (em === null ? '' : em === k ? '' : ' dim')
  return (
    <li
      className="kv-hr"
      style={{ '--i': i, '--ag': `var(${corDoAgente(indiceDoAgente(agentes, card.nome))})` } as CSSProperties}
    >
      <span className="kv-av">
        <Icone nome={iconeDaSkill(card.skill)} tamanho={15} />
      </span>
      <div className="kv-hr-t">
        <b>{card.tarefa}</b>
        <small>
          {card.skill ?? 'sem skill'} · {card.nome}
        </small>
      </div>
      <div className={`kv-hr-b${em === null ? '' : ' hl'}`}>
        {fatias.length > 0 ? (
          <>
            <div className="kv-barra" role="img" aria-label="Tempo por etapa">
              {fatias.map((f) => {
                const e = ETAPAS[f.k]
                return (
                  <i
                    key={f.k}
                    className={`kv-sg${classe(f.k)}`}
                    style={{ '--c': `var(${e?.cor})`, '--d': f.d } as CSSProperties}
                    title={`${e?.nome} · ${fmtLongo(f.d)} · ${Math.round((f.d / soma) * 100)}%`}
                    onMouseEnter={() => setEm(f.k)}
                    onMouseLeave={() => setEm(null)}
                  />
                )
              })}
            </div>
            <div className="kv-leg">
              {fatias.map((f) => (
                <span
                  key={f.k}
                  className={`kv-lg${classe(f.k)}`}
                  onMouseEnter={() => setEm(f.k)}
                  onMouseLeave={() => setEm(null)}
                >
                  <i style={{ '--c': `var(${ETAPAS[f.k]?.cor})` } as CSSProperties} />
                  {ETAPAS[f.k]?.curto} {fmt(f.d)}
                </span>
              ))}
            </div>
          </>
        ) : (
          <div className="kv-sem-tempo" title="O tempo por etapa não foi visto: o card já estava no kanban quando o Mãozinha começou a acompanhar.">
            —
          </div>
        )}
      </div>
      <div className="kv-hr-n">
        <b>{total === null ? '—' : fmtLongo(total)}</b>
        <small>
          #{card.num}
          {card.fim !== undefined && ` · às ${horaDoRelogio(card.fim)}`}
        </small>
      </div>
    </li>
  )
}

export function ListaConcluidos(p: PropsLista): React.JSX.Element {
  const lista = useRef<HTMLUListElement>(null)
  const [altura, setAltura] = useState(TOPO + 40)
  useLayoutEffect(() => {
    const cheia = lista.current?.scrollHeight ?? 0
    setAltura(TOPO + Math.min(cheia, MAX_LISTA))
  }, [p.cards])
  const comTempo = p.cards.flatMap((c) => {
    const t = totalDoCard(c, c.fim ?? 0)
    return t === null ? [] : [t]
  })
  const media = comTempo.length > 0 ? comTempo.reduce((a, b) => a + b, 0) / comTempo.length : null
  const n = p.cards.length
  const meta = n === 0 ? '' : `${n} ${n === 1 ? 'card' : 'cards'}${media === null ? '' : ` · média ${fmtLongo(media)}`}`
  return (
    <section
      className="kv-hist"
      aria-label="Cards concluídos"
      inert={!p.aberta}
      style={{ '--hh': `${altura}px` } as CSSProperties}
    >
      <header className="kv-hi-top">
        <button className="kv-hi-volta nodrag" ref={p.voltarRef} onClick={p.aoFechar}>
          <Icone nome="volta" tamanho={16} />
          Voltar ao quadro
        </button>
        <b>Concluídos</b>
        <span className="kv-hi-meta">{meta}</span>
        <kbd>Esc</kbd>
      </header>
      <ul className={`kv-hi-lista${p.aberta ? ' entra' : ''}`} ref={lista}>
        {n === 0 ? (
          <li className="kv-hi-vazio">Nenhum card concluído ainda.</li>
        ) : (
          p.cards.map((c, i) => <Linha key={c.num} card={c} agentes={p.agentes} i={i} />)
        )}
      </ul>
    </section>
  )
}
