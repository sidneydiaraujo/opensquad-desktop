// Onde fica cada coisa da etiqueta do kanban ao vivo, por modo (Fatia 47): estacoes da regua, trilho e ticket de
// cada card, coluna do maximizado e o conector. Funcao pura, igual ao layout.js da proposta B
// (docs/discovery/kanban-vivo/proposta-b): a tela so escreve estes numeros em variaveis CSS e o CSS anima.
import type { IndiceEtapa } from '../../../shared/ipcKanban'
import { ETAPA_BLOQUEADO, ETAPA_CONCLUIDO } from './etapas'
import { MOSTRA_FEITOS, type Modo } from './modelo'

const REGUA = 60 // altura da regua de estacoes
const TK_W = 284 // largura do ticket (normal)
const TK_H = 38 // altura do ticket (normal)
const LINHA = 52 // altura de uma linha de trilho (ticket + haste + trilho + respiro)
const CARD_MAX = 104 // altura do ticket na coluna (maximizado): faixa do canhoto + corpo
const BORDA = 16 // folga lateral da regua
const ALTURA_MIN = 130
const ALTURA_MIN_MAX = 410

/** Largura da etiqueta por modo: [1 terminal, varios terminais]. */
const LARGURA: Record<Modo, [number, number]> = { min: [640, 640], normal: [860, 1224], max: [1240, 1240] }

export const largura = (modo: Modo, varios: boolean): number => LARGURA[modo][varios ? 1 : 0]

/** O que o layout precisa saber de cada ticket (os concluidos que voam para a pilha vem com `pilha`). */
export interface EntradaTicket {
  num: number
  /** A etapa de verdade (a posicao vai para ela na hora; a cara do ticket espera a viagem). */
  etapa: IndiceEtapa
  /** Indice do agente (a ordem dos trilhos quando ha varios terminais). */
  agente: number
  alerta: boolean
  bloqueado: boolean
  /** Concluido que ja voa para a pilha (so fora do maximizado). */
  pilha: boolean
}

export interface PosTicket {
  x: number
  y: number
  w: number
  h: number
  /** Largura e deslocamento da linha extra (motivo do bloqueio, pedido de permissao). */
  exw: number
  exx: number
  /** Trilho do card (so no normal): topo e comprimento aceso. */
  ty: number
  tw: number
}

export interface Estacao {
  x: number
  ew: number
}

export interface Coluna {
  x: number
  cw: number
}

export interface Geometria {
  W: number
  /** Altura do mapa. */
  mh: number
  estacoes: Estacao[]
  linha: { left: number; width: number; lit: number }
  tickets: Map<number, PosTicket>
  colunas: Coluna[]
  /** Botao "Ver os N concluidos" do maximizado. */
  mais: { on: boolean; x: number; y: number; w: number }
  pilhaX: number
}

const arred = (n: number): number => Math.round(n * 100) / 100
const entre = (v: number, min: number, max: number): number => Math.min(Math.max(v, min), max)

/** Alturas extras sob o ticket: o pedido de permissao e o motivo do bloqueio. */
const extra = (t: EntradaTicket, max: boolean): number => (t.alerta ? (max ? 74 : 32) : t.bloqueado ? (max ? 40 : 22) : 0)

/** Ordem dos trilhos: por terminal (quando ha varios) e depois pela ordem de nascimento. */
export function ordenar(tickets: EntradaTicket[], varios: boolean): EntradaTicket[] {
  return [...tickets].sort((a, b) => (varios ? a.agente - b.agente : 0) || a.num - b.num)
}

interface Base {
  W: number
  max: boolean
  /** Centro da estacao i. */
  xs: (i: number) => number
  w: number
  h: number
  cw: number
}

function base(modo: Modo, varios: boolean): Base {
  const W = largura(modo, varios)
  if (modo === 'max') {
    const cw = (W - 32) / 7
    return { W, max: true, xs: (i) => BORDA + cw * (i + 0.5), w: cw - 14, h: CARD_MAX, cw }
  }
  const x0 = BORDA + TK_W / 2
  const passo = (W - 32 - TK_W) / 6
  return { W, max: false, xs: (i) => x0 + passo * i, w: TK_W, h: TK_H, cw: passo }
}

function posicao(b: Base, x: number, y: number): PosTicket {
  const exw = b.max ? b.w : 420
  const exx = b.max ? 0 : entre(x - exw / 2, 8, b.W - exw - 8) - (x - b.w / 2)
  return { x: arred(x), y: arred(y), w: arred(b.w), h: b.h, exw, exx: arred(exx), ty: 0, tw: 0 }
}

/** Maximizado: cada etapa e uma coluna e o ticket vira card empilhado nela. */
function colunasMax(b: Base, fluxo: EntradaTicket[], totalConcluidos: number): Pick<Geometria, 'tickets' | 'mais' | 'colunas'> & { mh: number } {
  const tickets = new Map<number, PosTicket>()
  const col = [0, 0, 0, 0, 0, 0, 0]
  for (const t of fluxo) {
    tickets.set(t.num, posicao(b, b.xs(t.etapa), REGUA + 12 + (col[t.etapa] ?? 0)))
    col[t.etapa] = (col[t.etapa] ?? 0) + CARD_MAX + 8 + extra(t, true)
  }
  const on = totalConcluidos > MOSTRA_FEITOS
  const mais = {
    on,
    x: arred(BORDA + b.cw * 6 + 4),
    y: arred(REGUA + 12 + (col[ETAPA_CONCLUIDO] ?? 0)),
    w: arred(b.cw - 8),
  }
  if (on) col[ETAPA_CONCLUIDO] = (col[ETAPA_CONCLUIDO] ?? 0) + 36
  const colunas = Array.from({ length: 7 }, (_, i) => ({ x: arred(BORDA + b.cw * i + 4), cw: arred(b.cw - 8) }))
  return { tickets, mais, colunas, mh: Math.max(REGUA + 12 + Math.max(...col) + 6, ALTURA_MIN_MAX) }
}

/** Normal e minimizado: um trilho por card, o ticket centrado na estacao dele. */
function trilhos(b: Base, fluxo: EntradaTicket[], varios: boolean): Pick<Geometria, 'tickets' | 'colunas'> & { mh: number } {
  const tickets = new Map<number, PosTicket>()
  let y = REGUA + 4
  let anterior: number | null = null
  for (const t of fluxo) {
    if (varios && anterior !== null && t.agente !== anterior) y += 4 // respiro entre terminais
    anterior = t.agente
    const p = posicao(b, b.xs(t.etapa), y)
    p.ty = arred(y + TK_H + 6)
    p.tw = arred(b.xs(t.etapa) - BORDA)
    tickets.set(t.num, p)
    y += LINHA + extra(t, false)
  }
  const colunas = Array.from({ length: 7 }, () => ({ x: arred(b.xs(3)), cw: 0 }))
  return { tickets, colunas, mh: Math.max(y + 4, ALTURA_MIN) }
}

export function geometria(modo: Modo, varios: boolean, tickets: EntradaTicket[], totalConcluidos: number): Geometria {
  const b = base(modo, varios)
  const fluxo = ordenar(tickets.filter((t) => b.max || !t.pilha), varios)
  const parte = b.max
    ? colunasMax(b, fluxo, totalConcluidos)
    : { ...trilhos(b, fluxo, varios), mais: { on: false, x: 0, y: 0, w: 0 } }
  // concluido voando para a pilha: vai para o canto da regua, onde ela fica
  if (!b.max) for (const t of tickets) if (t.pilha) parte.tickets.set(t.num, posicao(b, b.W - 40, 22))
  const estacoes = Array.from({ length: 7 }, (_, i) => ({ x: arred(b.xs(i)), ew: arred(b.max ? b.cw - 10 : 100) }))
  return {
    W: b.W,
    mh: arred(parte.mh),
    estacoes,
    linha: { left: arred(b.xs(0)), width: arred(b.xs(6) - b.xs(0)), lit: 0 },
    tickets: parte.tickets,
    colunas: parte.colunas,
    mais: parte.mais,
    pilhaX: b.W - 40,
  }
}

/** O trecho aceso da regua vai ate a etapa do card em foco (o que se mexeu por ultimo). */
export function trechoAceso(g: Geometria, focoEtapa: IndiceEtapa | null): number {
  const fim = g.estacoes[focoEtapa ?? 0]?.x ?? 0
  return arred(fim - (g.estacoes[0]?.x ?? 0))
}

export interface EstadoEstacao {
  /** Quantos tickets estao nela. */
  n: number
  ocupada: boolean
  /** A regua ja passou por ela (ate a etapa do card em foco). */
  passou: boolean
  foco: boolean
  alerta: boolean
  bloqueada: boolean
}

/** Como cada estacao se mostra: ocupada, ja percorrida, com alerta ou bloqueio. */
export function estadoDasEstacoes(tickets: EntradaTicket[], focoEtapa: IndiceEtapa | null, max: boolean): EstadoEstacao[] {
  return Array.from({ length: 7 }, (_, i) => {
    const nela = tickets.filter((t) => t.etapa === i && (max || !t.pilha))
    return {
      n: nela.length,
      ocupada: nela.length > 0,
      passou: focoEtapa !== null && i <= focoEtapa,
      foco: focoEtapa !== null && i === focoEtapa,
      alerta: nela.some((t) => t.alerta),
      bloqueada: nela.some((t) => t.bloqueado || t.etapa === ETAPA_BLOQUEADO),
    }
  })
}

/** Pontos do conector, em pixels do quadro: o botao (`bx`,`by`), a base da etiqueta (`ly`) e as bordas dela. */
export interface PontosConector {
  bx: number
  by: number
  ly: number
  esq: number
  dir: number
}

/** O conector pontilhado do botao do kanban ate a base da etiqueta (em cotovelo, cantos redondos). */
export function caminhoDoConector(p: PontosConector): { d: string; lx: number } {
  const { bx, by, ly } = p
  const lx = entre(bx, p.esq + 40, p.dir - 40)
  if (Math.abs(lx - bx) < 2) return { d: `M${bx} ${by}V${ly}`, lx }
  const meio = ly + 9 // cotovelo logo abaixo da etiqueta, longe das abas
  const k = 7
  const s = Math.sign(lx - bx)
  const d = `M${bx} ${by}V${meio + k}Q${bx} ${meio} ${bx + s * k} ${meio}H${lx - s * k}Q${lx} ${meio} ${lx} ${meio - k}V${ly}`
  return { d, lx }
}
