// Do painel que o main entrega ao que a etiqueta desenha (Fatia 47): os tickets (ativos + concluidos que ainda estao
// na tela), os agentes, os contadores do chip. Funcao pura: o relogio entra como argumento (dados.test.ts).
import type { CardVivo, IndiceEtapa, PainelKanban } from '../../../shared/ipcKanban'
import { ETAPA_BLOQUEADO, ETAPA_CONCLUIDO, trabalhando } from './etapas'
import type { NomeIcone } from '../componentes/icones'
import type { EntradaTicket } from './layout'
import {
  agentesDoEscopo,
  ativosDoEscopo,
  concluidosDoEscopo,
  faseDoConcluido,
  indiceDoAgente,
  MOSTRA_FEITOS,
  ultimaAtividade,
  type AlertaKanban,
  type Escopo,
  type Modo,
} from './modelo'

export interface TicketKanban {
  card: CardVivo
  /** A etapa de verdade; concluido e sempre 6. */
  etapa: IndiceEtapa
  agente: number
  alerta: AlertaKanban | null
  /** ativo = andando; feito = concluido no lugar (3 s); pilha = concluido voando para a pilha. */
  fase: 'ativo' | 'feito' | 'pilha'
}

export interface DadosKanban {
  tickets: TicketKanban[]
  /** O mesmo, no formato do layout (o concluido so vai para a pilha fora do maximizado). */
  entradas: EntradaTicket[]
  /** Todos os concluidos do escopo, do mais recente ao mais antigo: o selo e a lista contam estes. */
  concluidos: CardVivo[]
  agentes: string[]
  varios: boolean
  /** Etapa do card que se mexeu por ultimo (o trecho aceso da regua vai ate ela). */
  focoEtapa: IndiceEtapa | null
  /** O ticket em foco (o ponto maior da linha miniatura). */
  focoNum: number | null
  alertas: number
  bloqueados: number
  andando: number
  ativos: number
}

const maisRecentesPrimeiro = (a: CardVivo, b: CardVivo): number => (b.fim ?? 0) - (a.fim ?? 0) || b.num - a.num

export interface OpcoesDados {
  escopo: Escopo
  modo: Modo
  alertas: AlertaKanban[]
  /** O relogio entra de fora (ms desde 1970) para o teste decidir a hora. */
  agora: number
  /**
   * Quando a tela viu cada card concluido pela primeira vez (num -> ms). O main leva ate ~1 s para avisar, entao o
   * ticket conta os 3 s de FEITO a partir de quando chegou na tela, nao de quando o agente escreveu a linha.
   */
  vistos?: ReadonlyMap<number, number>
}

/** So os concluidos desta janela de tempo (ms) ganham os 3 s de festa; os antigos so contam no selo e na lista. */
export const RECENTE_MS = 10_000

/** Anota os concluidos recentes que a tela ainda nao tinha visto e esquece os que ja nao importam. */
export function anotarVistos(concluidos: CardVivo[], vistos: Map<number, number>, agora: number): void {
  const recentes = new Set<number>()
  for (const c of concluidos) {
    if (c.fim === undefined || agora - c.fim > RECENTE_MS) continue
    recentes.add(c.num)
    if (!vistos.has(c.num)) vistos.set(c.num, agora)
  }
  for (const num of [...vistos.keys()]) if (!recentes.has(num)) vistos.delete(num)
}

/** A hora que vale para o ticket: a do agente ou, se a tela so soube depois, a de quando soube. */
export const fimPercebido = (c: CardVivo, vistos: ReadonlyMap<number, number> | undefined): number | undefined =>
  c.fim === undefined ? undefined : Math.max(c.fim, vistos?.get(c.num) ?? 0)

export function montarDados(painel: PainelKanban, { escopo, modo, alertas, agora, vistos }: OpcoesDados): DadosKanban {
  const ativos = ativosDoEscopo(painel, escopo)
  const concluidos = [...concluidosDoEscopo(painel, escopo)].sort(maisRecentesPrimeiro)
  const agentes = agentesDoEscopo(painel, escopo)
  const max = modo === 'max'
  const doCard = (card: CardVivo, fase: TicketKanban['fase']): TicketKanban => ({
    card,
    etapa: fase === 'ativo' ? card.etapa : ETAPA_CONCLUIDO,
    agente: indiceDoAgente(agentes, card.nome),
    alerta: fase === 'ativo' ? (alertas.find((a) => a.num === card.num) ?? null) : null,
    fase,
  })
  // maximizado: a coluna Concluido guarda os 2 mais recentes para sempre; nos outros modos so quem acabou de concluir
  const feitos = max
    ? concluidos.slice(0, MOSTRA_FEITOS).map((c) => doCard(c, 'feito'))
    : concluidos.flatMap((c) => {
        const fase = faseDoConcluido(fimPercebido(c, vistos), agora)
        return fase === 'fora' ? [] : [doCard(c, fase)]
      })
  const tickets = [...ativos.map((c) => doCard(c, 'ativo')), ...feitos]
  const emFoco = tickets
    .filter((t) => t.fase !== 'pilha')
    .reduce<TicketKanban | null>((m, t) => (!m || ultimaAtividade(t.card) >= ultimaAtividade(m.card) ? t : m), null)
  const doAtivo = tickets.filter((t) => t.fase === 'ativo')
  return {
    tickets,
    entradas: tickets.map((t) => ({
      num: t.card.num,
      etapa: t.etapa,
      agente: t.agente,
      alerta: t.alerta !== null,
      bloqueado: t.etapa === ETAPA_BLOQUEADO,
      pilha: t.fase === 'pilha' && !max,
    })),
    concluidos,
    agentes,
    varios: agentes.length > 1,
    focoEtapa: emFoco?.etapa ?? null,
    focoNum: emFoco?.card.num ?? null,
    alertas: doAtivo.filter((t) => t.alerta).length,
    bloqueados: doAtivo.filter((t) => t.etapa === ETAPA_BLOQUEADO).length,
    andando: doAtivo.filter((t) => (trabalhando(t.etapa) || t.etapa === 5) && !t.alerta).length,
    ativos: doAtivo.length,
  }
}

/** O chip de estado do cabecalho da etiqueta: o que mais precisa do Sidney primeiro (permissao, bloqueio, trabalho). */
export interface ChipEstado {
  classe: 'esp' | 'perigo' | 'trab' | 'ok' | 'dorme'
  icone: NomeIcone
  texto: string
}

export function chipDoEstado(d: DadosKanban, ligado: boolean): ChipEstado {
  if (!ligado) return { classe: 'dorme', icone: 'lua', texto: 'desligado' }
  if (d.alertas > 0) {
    const soPermissao = d.tickets.every((t) => !t.alerta || t.alerta.motivo === 'permissao')
    const texto = soPermissao ? (d.alertas === 1 ? 'pede permissão' : 'pedem permissão') : d.alertas === 1 ? 'espera você' : 'esperam você'
    return { classe: 'esp', icone: 'sino', texto: `${d.alertas} ${texto}` }
  }
  if (d.bloqueados > 0) return { classe: 'perigo', icone: 'parar', texto: `${d.bloqueados} ${d.bloqueados === 1 ? 'bloqueado' : 'bloqueados'}` }
  if (d.andando > 0) return { classe: 'trab', icone: 'gira', texto: `${d.andando} em andamento` }
  if (d.ativos > 0) return { classe: 'dorme', icone: 'check', texto: 'na fila' }
  return { classe: 'ok', icone: 'check', texto: d.concluidos.length > 0 ? 'tudo em dia' : 'nenhum card' }
}

/** A linha de baixo do titulo: "6 cards . 3 terminais". */
export function subtituloDaEtiqueta(d: DadosKanban): string {
  const cards = `${d.ativos} ${d.ativos === 1 ? 'card' : 'cards'}`
  const n = Math.max(d.agentes.length, 1)
  return `${cards} · ${n} ${n === 1 ? 'terminal' : 'terminais'}`
}
