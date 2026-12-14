// O cabecalho da etiqueta do kanban ao vivo (Fatia 47): titulo, a linha miniatura (so minimizada), o chip de estado,
// o seletor "Este terminal / Projeto todo", o selo de concluidos (minimizada e maximizada), o interruptor Ligar /
// Desligar kanban (A24) e os botoes minimizar, maximizar e fechar. E tambem a faixa inteira quando minimizada.
import type { CSSProperties } from 'react'
import { Icone } from '../componentes/Icone'
import { chipDoEstado, subtituloDaEtiqueta, type DadosKanban } from './dados'
import { ETAPAS, etapaDe } from './etapas'
import type { Escopo, Modo } from './modelo'

interface Props {
  dados: DadosKanban
  modo: Modo
  escopo: Escopo
  /** Quantos terminais o painel liga a este (o seletor so faz diferenca com mais de um). */
  terminais: number
  ligado: boolean
  ocupado: boolean
  aviso: string | null
  listaAberta: boolean
  aoEscopo(escopo: Escopo): void
  aoLigar(ligado: boolean): void
  aoModo(modo: Modo): void
  aoFechar(): void
  aoAbrirLista(): void
}

/** A linha miniatura da minimizada: as estacoes e uma presilha retangular por card andando. */
function Mini({ dados }: { dados: DadosKanban }): React.JSX.Element {
  const foco = etapaDe(dados.focoEtapa ?? 0)
  return (
    <div
      className="kv-mini"
      aria-hidden="true"
      style={{ '--ecf': `var(${foco.cor})`, '--lw': `${((dados.focoEtapa ?? 0) / 6) * 100}%` } as CSSProperties}
    >
      <div className="kv-mini-tr">
        <i className="kv-mini-lit" />
        {ETAPAS.map((e, i) => (
          <i key={e.k} className="kv-mini-no" style={{ '--e': `${(i / 6) * 100}%`, '--ce': `var(${e.cor})` } as CSSProperties} />
        ))}
        {dados.tickets
          .filter((t) => t.fase !== 'pilha')
          .map((t) => (
            <i
              key={t.card.num}
              className={`kv-pt${t.card.num === dados.focoNum ? ' foco' : ''}${t.alerta ? ' alerta' : ''}`}
              style={
                {
                  '--e': `${(t.etapa / 6) * 100}%`,
                  '--ec': `var(${etapaDe(t.etapa).cor})`,
                  '--ag': `var(--time-${(t.agente % 5) + 1})`,
                } as CSSProperties
              }
            />
          ))}
      </div>
    </div>
  )
}

function SeletorEscopo(p: { escopo: Escopo; terminais: number; aoEscopo(e: Escopo): void }): React.JSX.Element {
  const rotulo =
    p.escopo === 'todo' ? 'Projeto todo' : p.terminais > 1 ? `Este + ${p.terminais - 1} ligado${p.terminais > 2 ? 's' : ''}` : 'Este terminal'
  return (
    <button
      className="kv-escopo nodrag"
      aria-pressed={p.escopo === 'todo'}
      title={
        p.escopo === 'todo'
          ? 'Mostrando os cards de todos os agentes do projeto. Clique para ver só este terminal e os ligados a ele.'
          : 'Mostrando só os cards deste terminal e dos ligados a ele. Clique para ver o projeto todo.'
      }
      onClick={() => p.aoEscopo(p.escopo === 'todo' ? 'este' : 'todo')}
    >
      {rotulo}
    </button>
  )
}

/** O selo de concluidos: botao que abre a lista (so aparece na minimizada e na maximizada; no normal a pilha faz isso). */
function SeloConcluidos(p: { n: number; aberta: boolean; aoAbrir(): void }): React.JSX.Element {
  return (
    <button
      className="kv-chip ok kv-feitos nodrag"
      aria-haspopup="true"
      aria-expanded={p.aberta}
      aria-label={`${p.n} concluídos. Abrir a lista`}
      title="Ver os concluídos, com o tempo de cada etapa"
      onClick={p.aoAbrir}
    >
      <Icone nome="check" tamanho={14} />
      <span>{p.n}</span>
      <span className="kv-feitos-t">{p.n === 1 ? ' concluído' : ' concluídos'}</span>
    </button>
  )
}

/** O interruptor Ligar / Desligar kanban (A24): quem liga e o agente do quadro, nao a etiqueta. */
function Interruptor(p: { ligado: boolean; ocupado: boolean; aoLigar(ligado: boolean): void }): React.JSX.Element {
  return (
    <button
      className="kv-liga nodrag"
      role="switch"
      aria-checked={p.ligado}
      aria-label="Kanban deste agente"
      disabled={p.ocupado}
      title={
        p.ligado
          ? 'Kanban ligado: este agente atualiza o KANBAN.md do projeto. Clique para desligar.'
          : 'Kanban desligado. Clique para ligar: o agente passa a atualizar o KANBAN.md do projeto (um só por projeto).'
      }
      onClick={() => p.aoLigar(!p.ligado)}
    >
      <span className="kv-liga-trilho" aria-hidden="true">
        <i />
      </span>
      {p.ligado ? 'Ligado' : 'Desligado'}
    </button>
  )
}

function BotoesDeModo(p: { modo: Modo; aoModo(m: Modo): void; aoFechar(): void }): React.JSX.Element {
  const { modo } = p
  return (
    <div className="kv-btns">
      <button
        className="kv-bt nodrag"
        aria-label={modo === 'min' ? 'Restaurar' : 'Minimizar'}
        onClick={() => p.aoModo(modo === 'min' ? 'normal' : 'min')}
      >
        <Icone nome={modo === 'min' ? 'max' : 'min'} tamanho={16} />
      </button>
      <button
        className="kv-bt nodrag"
        aria-label={modo === 'max' ? 'Restaurar' : 'Maximizar'}
        onClick={() => p.aoModo(modo === 'max' ? 'normal' : 'max')}
      >
        <Icone nome={modo === 'max' ? 'min' : 'max'} tamanho={16} />
      </button>
      <button className="kv-bt nodrag" aria-label="Fechar a etiqueta" onClick={p.aoFechar}>
        <Icone nome="x" tamanho={16} />
      </button>
    </div>
  )
}

export function CabecalhoEtiqueta(p: Props): React.JSX.Element {
  const { dados, modo } = p
  const chip = chipDoEstado(dados, p.ligado)
  return (
    <header className="kv-topo">
      <div className="kv-id">
        <span className="kv-ic">
          <Icone nome="kanban" tamanho={18} />
        </span>
        <div className="kv-nome">
          <b>Kanban ao vivo</b>
          <small role={p.aviso ? 'status' : undefined}>{p.aviso ?? subtituloDaEtiqueta(dados)}</small>
        </div>
      </div>
      <Mini dados={dados} />
      <span className={`kv-chip ${chip.classe}`} role="status">
        <Icone nome={chip.icone} tamanho={14} className={chip.icone === 'gira' ? 'kv-gira' : undefined} />
        {chip.texto}
      </span>
      {modo !== 'min' && p.ligado && <SeletorEscopo escopo={p.escopo} terminais={p.terminais} aoEscopo={p.aoEscopo} />}
      {p.ligado && <SeloConcluidos n={dados.concluidos.length} aberta={p.listaAberta} aoAbrir={p.aoAbrirLista} />}
      {modo !== 'min' && <Interruptor ligado={p.ligado} ocupado={p.ocupado} aoLigar={p.aoLigar} />}
      <BotoesDeModo modo={modo} aoModo={p.aoModo} aoFechar={p.aoFechar} />
    </header>
  )
}
