// Desfazer e refazer dos blocos (T38.3). Puro e imutavel: a pilha so guarda operacoes; quem aplica e o main.
import type { Op } from '../../../../shared/blocos/ops'

export interface Passo {
  fazer: Op[]
  desfazer: Op[]
  /** Junta edicoes seguidas do mesmo texto (ex.: 'texto:<id>'). */
  chave?: string
  /** Rev de cada bloco antes do passo, quando ele junta varias edicoes (senao, o revBase do `fazer`). */
  antes?: Record<string, number>
  /** Quando entrou (ms): so serve para juntar pela chave. */
  em?: number
}

export interface Pilha {
  feitos: Passo[]
  desfeitos: Passo[]
}

export const PILHA_VAZIA: Pilha = { feitos: [], desfeitos: [] }
export const MAX_PASSOS = 100
/** Edicoes com a mesma chave a menos disto do topo viram um passo so. */
export const JUNTAR_MS = 2000

/** As ops que so valem para uma versao do bloco (trocar o tipo tambem, Fatia 53). */
const temRev = (o: Op): o is Extract<Op, { op: 'atualizar' | 'virar' }> => o.op === 'atualizar' || o.op === 'virar'

const revsDe = (ops: Op[]): Record<string, number> => Object.fromEntries(ops.flatMap((o) => (temRev(o) ? [[o.id, o.revBase]] : [])))

/**
 * Desfazer (ou refazer) tambem sobe o rev do bloco. O passo vizinho da pilha esperava o rev de antes; se era
 * exatamente esse, quem mudou fomos nos: passa a esperar o novo. Se outra mao mexeu no meio, os numeros nao batem e a
 * recusa continua valendo.
 */
function acompanharRev(ops: Op[], esperava: Record<string, number>, agora: Record<string, number>): Op[] {
  return ops.map((o) => (temRev(o) && agora[o.id] !== undefined && o.revBase === esperava[o.id] ? { ...o, revBase: agora[o.id]! } : o))
}

/** O `desfazer` do primeiro passo com o revBase do ultimo (o bloco subiu de rev a cada salvamento). */
function desfazerJunto(primeiro: Op[], ultimo: Op[]): Op[] {
  const revs = new Map<string, number>()
  for (const op of ultimo) if (op.op === 'atualizar') revs.set(op.id, op.revBase)
  return primeiro.map((op) => (op.op === 'atualizar' && revs.has(op.id) ? { ...op, revBase: revs.get(op.id)! } : op))
}

/** Guarda o que acabou de ser aceito (desfazer = inversas da resposta). Limpa os desfeitos. Mesma `chave` do topo
 * em ate 2 s (`agora`) junta: fica o `desfazer` do primeiro e o `fazer` do ultimo. */
export function registrar(p: Pilha, passo: Passo, agora: number): Pilha {
  if (passo.desfazer.length === 0) return p
  const topo = p.feitos[p.feitos.length - 1]
  const junta = !!passo.chave && topo?.chave === passo.chave && topo.em !== undefined && agora - topo.em <= JUNTAR_MS
  if (topo && junta) {
    const unido: Passo = { fazer: passo.fazer, desfazer: desfazerJunto(topo.desfazer, passo.desfazer), chave: passo.chave, antes: topo.antes ?? revsDe(topo.fazer), em: agora }
    return { feitos: [...p.feitos.slice(0, -1), unido], desfeitos: [] }
  }
  const feitos = [...p.feitos, { ...passo, em: agora }]
  return { feitos: feitos.slice(Math.max(0, feitos.length - MAX_PASSOS)), desfeitos: [] }
}

/** Tira o topo dos feitos (quem chama manda `passo.desfazer` ao main e depois chama `aposDesfazer`). */
export function paraDesfazer(p: Pilha): { pilha: Pilha; passo: Passo } | null {
  const passo = p.feitos[p.feitos.length - 1]
  return passo ? { pilha: { ...p, feitos: p.feitos.slice(0, -1) }, passo } : null
}

/** Tira o topo dos desfeitos (quem chama manda `passo.fazer` e depois chama `aposRefazer`). */
export function paraRefazer(p: Pilha): { pilha: Pilha; passo: Passo } | null {
  const passo = p.desfeitos[p.desfeitos.length - 1]
  return passo ? { pilha: { ...p, desfeitos: p.desfeitos.slice(0, -1) }, passo } : null
}

/** Depois que o main respondeu ao desfazer: as inversas dessa resposta viram o `fazer` do refazer. */
export function aposDesfazer(p: Pilha, passo: Passo, inversas: Op[]): Pilha {
  if (inversas.length === 0) return p
  const refazer: Passo = { fazer: inversas, desfazer: passo.desfazer, chave: passo.chave }
  const [antes, agora] = [passo.antes ?? revsDe(passo.fazer), revsDe(inversas)]
  const feitos = p.feitos.map((f) => ({ ...f, desfazer: acompanharRev(f.desfazer, antes, agora) }))
  return { feitos, desfeitos: [...p.desfeitos, refazer].slice(-MAX_PASSOS) }
}

/** Depois que o main respondeu ao refazer: as inversas viram o `desfazer` do passo, que volta aos feitos. */
export function aposRefazer(p: Pilha, passo: Passo, inversas: Op[]): Pilha {
  if (inversas.length === 0) return p
  const feito: Passo = { fazer: passo.fazer, desfazer: inversas, chave: passo.chave }
  const [antes, agora] = [revsDe(passo.desfazer), revsDe(inversas)]
  const desfeitos = p.desfeitos.map((d) => ({ ...d, fazer: acompanharRev(d.fazer, antes, agora) }))
  return { desfeitos, feitos: [...p.feitos, feito].slice(-MAX_PASSOS) }
}
