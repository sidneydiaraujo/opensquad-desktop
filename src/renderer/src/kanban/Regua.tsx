// A regua de estacoes do kanban ao vivo (Fatia 47): as sete etapas numa linha (o trecho percorrido acende na cor da
// etapa do card em foco), as guias pontilhadas, as colunas do maximizado e a pilha de concluidos (um botao que abre a
// lista). Quem decide onde cada coisa fica e o layout.ts; aqui so se escrevem os numeros em variaveis CSS.
import type { CSSProperties } from 'react'
import { Icone } from '../componentes/Icone'
import { ETAPAS, etapaDe } from './etapas'
import type { Estacao as GeoEstacao, EstadoEstacao, Geometria } from './layout'
import type { IndiceEtapa } from '../../../shared/ipcKanban'

interface Props {
  g: Geometria
  estados: EstadoEstacao[]
  max: boolean
  /** Quantos concluidos (o mesmo numero do selo do cabecalho e da lista). */
  concluidos: number
  focoEtapa: IndiceEtapa | null
  /** Trecho aceso da linha, em px. */
  aceso: number
  pilhaBate: boolean
  listaAberta: boolean
  aoAbrirLista(): void
}

const px = (n: number): string => `${n}px`
const SEM_ESTADO: EstadoEstacao = { n: 0, ocupada: false, passou: false, foco: false, alerta: false, bloqueada: false }

function Estacao(p: { i: number; e: GeoEstacao; s: EstadoEstacao; max: boolean; concluidos: number }): React.JSX.Element {
  const { i, e, s } = p
  const etapa = ETAPAS[i] ?? etapaDe(0)
  const classes = [
    'kv-est',
    s.passou && 'passou',
    s.ocupada && 'ocupada',
    s.foco && 'foco',
    i === 6 && 'fim',
    s.alerta && 'alerta',
    s.bloqueada && 'bloq',
  ]
  return (
    <div
      className={classes.filter(Boolean).join(' ')}
      style={{ '--x': px(e.x), '--ew': px(e.ew), '--ce': `var(${etapa.cor})` } as CSSProperties}
      title={etapa.longo}
    >
      <div className="kv-no">
        <Icone nome="check" tamanho={11} traco={2.6} className="kv-i-ok" />
        <Icone nome="sino" tamanho={11} traco={2.6} className="kv-i-sino" />
        <Icone nome="parar" tamanho={11} traco={2.6} className="kv-i-stop" />
      </div>
      <div className="kv-nm">{p.max ? etapa.longo : etapa.nome}</div>
      <span className="kv-n">{p.max && i === 6 ? p.concluidos : (s.n ?? 0)}</span>
    </div>
  )
}

export function Regua(p: Props): React.JSX.Element {
  const { g, estados, max } = p
  const cor = etapaDe(p.focoEtapa ?? 0).cor
  const pilha = Math.min(p.concluidos, 3)
  return (
    <>
      <div className="kv-cols">
        {g.colunas.map((c, i) => (
          <i
            key={i}
            className={`kv-col${estados[i]?.ocupada ? '' : ' vazia'}`}
            style={{ '--x': px(c.x), '--cw': px(c.cw) } as CSSProperties}
          />
        ))}
      </div>
      <div className="kv-guias">
        {g.estacoes.map((e, i) => (
          <i key={i} className="kv-guia" style={{ '--x': px(e.x) } as CSSProperties} />
        ))}
      </div>
      <div
        className="kv-linha"
        style={{ left: g.linha.left, width: g.linha.width, '--ecf': `var(${cor})`, '--lit': px(p.aceso) } as CSSProperties}
      >
        <i className="kv-lit" />
      </div>
      <div>
        {g.estacoes.map((e, i) => (
          <Estacao key={i} i={i} e={e} s={estados[i] ?? SEM_ESTADO} max={max} concluidos={p.concluidos} />
        ))}
      </div>
      <button
        className={`kv-pilha n${pilha}${p.pilhaBate ? ' bate' : ''}`}
        style={{ '--px': px(g.pilhaX) } as CSSProperties}
        aria-haspopup="true"
        aria-expanded={p.listaAberta}
        aria-label={`${p.concluidos} concluídos. Abrir a lista`}
        title={`Ver os ${p.concluidos} concluídos, com o tempo de cada etapa`}
        onClick={p.aoAbrirLista}
      >
        <span className="fo">
          <i />
          <i />
          <i>
            <b>{p.concluidos}</b>
          </i>
        </span>
        concluídos
      </button>
    </>
  )
}
