// Desenhar pelo teclado (Fatia 53): Tab cria o proximo ja ligado, Enter cria um irmao, Ctrl+seta anda. Puro.
import type { Bloco, Caixa, DocumentoBlocos } from '../../../../shared/blocos'
import { alvoDoArranjo, arranjar, envolver, opsDoArranjo } from '../../../../shared/blocos/arranjo'
import { conectorPadrao } from '../../../../shared/blocos/conector'
import { aplicarOps, type Op } from '../../../../shared/blocos/ops'
import type { Direcao } from '../../../../shared/blocos/organizar'
import { filhosDeCada, ocultos, paiDe } from '../../../../shared/blocos/ramos'
import { crescerPara, deslizar, estorvos, zAcima } from './lugares'

/** Como o esquema cresce: a direcao da ultima vez que se organizou e se ele se arruma sozinho. */
export interface JeitoDoEsquema {
  direcao: Direcao
  manter: boolean
}
export interface Mesa extends JeitoDoEsquema {
  doc: DocumentoBlocos
  /** Caixas dos terminais e sites. */
  quadros: readonly Caixa[]
}
export interface Ids {
  bloco: string
  conector: string
}

const VAO_FILHO = 80
const VAO_IRMAO = 28

/** Mesmo jeito do bloco de onde ele nasceu, vazio. Caixa de texto gera uma forma: texto solto nao faz esquema. */
function parecido(base: Bloco, id: string, z: number): Bloco | null {
  if (base.tipo === 'frame') return null
  const comum = { id, z, rev: 0, origem: { de: 'usuario' as const }, texto: '', caixa: base.caixa }
  if (base.tipo === 'texto') return { ...comum, tipo: 'forma', forma: 'arredondado', cor: 'azul', borda: 'azul', caber: true, caixa: { ...base.caixa, largura: 180, altura: 80 } }
  const { etiquetas: _e, grupo: _g, travado: _t, recolhido: _r, soFrente: _f, soltos: _s, ...jeito } = base
  return { ...jeito, ...comum } as Bloco
}

/** Com "Manter organizado", o esquema se arruma em volta da raiz dele, que nao sai do lugar. */
export function comManter(m: Mesa, ops: Op[], id: string): Op[] {
  if (!m.manter) return ops
  const doc = aplicarOps(m.doc, ops).doc
  let raiz = id
  const vistos = new Set([id])
  for (let pai = paiDe(doc, raiz); pai && !vistos.has(pai); pai = paiDe(doc, raiz)) {
    vistos.add(pai)
    raiz = pai
  }
  const a = arranjar(doc, { ids: alvoDoArranjo(doc, [id]), direcao: m.direcao, fixo: raiz, quadros: m.quadros })
  return a ? [...ops, ...opsDoArranjo(a)] : ops
}

function nascer(m: Mesa, base: Bloco, de: Bloco, canto: { x: number; y: number }, ids: Ids): Op[] {
  const novo = parecido(base, ids.bloco, zAcima(m.doc))
  if (!novo) return []
  // descendo, os irmaos ficam lado a lado; nos outros, um embaixo do outro
  novo.caixa = deslizar({ ...novo.caixa, ...canto }, m.direcao === 'baixo' ? 'x' : 'y', estorvos(m.doc, m.quadros))
  const abrir: Op[] = de.tipo !== 'frame' && de.recolhido ? [{ op: 'atualizar', id: de.id, revBase: de.rev, campos: { recolhido: false } }] : []
  const ops: Op[] = [
    ...abrir,
    { op: 'criar', bloco: novo },
    { op: 'ligar', conector: conectorPadrao(ids.conector, { tipo: 'bloco', id: de.id }, { tipo: 'bloco', id: novo.id }) },
    ...(crescerPara(m.doc, de, [novo.caixa], m.quadros) ?? []),
  ]
  return comManter(m, ops, novo.id)
}

/** Tab: o proximo bloco, depois deste e abaixo (ou ao lado) dos que ja vieram. */
export function opsFilho(m: Mesa, id: string, ids: Ids): Op[] {
  const porId = new Map(m.doc.blocos.map((b) => [b.id, b]))
  const pai = porId.get(id)
  if (!pai || pai.tipo === 'frame') return []
  const irmaos = (filhosDeCada(m.doc.conectores).get(id) ?? []).flatMap((f) => porId.get(f)?.caixa ?? [])
  const u = irmaos.length > 0 ? envolver(irmaos) : null
  const p = pai.caixa
  const canto = m.direcao === 'baixo'
    ? { x: u ? u.x + u.largura + VAO_IRMAO : p.x, y: p.y + p.altura + VAO_FILHO }
    : { x: p.x + p.largura + VAO_FILHO, y: u ? u.y + u.altura + VAO_IRMAO : p.y }
  return nascer(m, pai, pai, canto, ids)
}

/** Enter: um irmao deste, ligado ao mesmo pai. Sem pai, nao ha irmao (lista vazia). */
export function opsIrmao(m: Mesa, id: string, ids: Ids): Op[] {
  const b = m.doc.blocos.find((x) => x.id === id)
  const pai = m.doc.blocos.find((x) => x.id === paiDe(m.doc, id))
  if (!b || b.tipo === 'frame' || !pai) return []
  const c = b.caixa
  const canto = m.direcao === 'baixo' ? { x: c.x + c.largura + VAO_IRMAO, y: c.y } : { x: c.x, y: c.y + c.altura + VAO_IRMAO }
  return nascer(m, b, pai, canto, ids)
}

export type Rumo = 'ArrowRight' | 'ArrowLeft' | 'ArrowDown' | 'ArrowUp'
const PASSO: Record<Rumo, readonly [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }

/** O bloco a vista mais perto naquele rumo; quem esta fora da linha conta como mais longe. */
export function vizinho(doc: DocumentoBlocos, id: string, rumo: Rumo): string | null {
  const [dx, dy] = PASSO[rumo]
  const meio = (c: Caixa): [number, number] => [c.x + c.largura / 2, c.y + c.altura / 2]
  const b = doc.blocos.find((x) => x.id === id)
  if (!b) return null
  const [cx, cy] = meio(b.caixa)
  const fora = ocultos(doc)
  let melhor: { id: string; d: number } | null = null
  for (const o of doc.blocos) {
    if (o.id === id || o.tipo === 'frame' || fora.has(o.id)) continue
    const [x, y] = meio(o.caixa)
    const ao = (x - cx) * dx + (y - cy) * dy
    const d = ao + 2 * Math.abs((x - cx) * dy + (y - cy) * dx)
    if (ao > 10 && (!melhor || d < melhor.d)) melhor = { id: o.id, d }
  }
  return melhor?.id ?? null
}
