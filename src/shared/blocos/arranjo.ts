// O "Organizar" aplicado a lousa (Fatia 53): quem entra, onde o esquema organizado cabe sem cobrir ninguem, quanto o
// frame cresce e por que lado cada seta sai. Puro; a tela (barra, teclado, lista colada) e o agente usam o mesmo.
import type { Bloco, Caixa, DocumentoBlocos } from '../blocos'
import { lugarLivre } from '../lugar'
import { deParaBlocos } from './conector'
import { dobraDoPonto } from './dobra'
import { contem } from './geometria'
import type { Op } from './ops'
import type { LugarNoBloco, SetaAjeitada } from './opsExtras'
import { organizar, type ArestaEsquema, type Direcao } from './organizar'
import { comRamos, esquemaDe, ocultos } from './ramos'

/** Folga entre o esquema e a borda do frame dele. */
const MARGEM = 40
const VAO = 28

export interface PedidoArranjo {
  ids: readonly string[]
  direcao: Direcao
  /** Este bloco nao sai do lugar: o resto se arruma em volta dele. */
  fixo?: string
  /** Terminais e sites: nada pode ficar atras deles. */
  quadros?: readonly Caixa[]
}

export interface Arranjo {
  caixas: Array<{ id: string; caixa: Caixa }>
  setas: SetaAjeitada[]
  /** O esquema nao cabia onde estava e foi para um espaco livre. */
  desviou: boolean
}

const cruzam = (a: Caixa, b: Caixa): boolean =>
  a.x < b.x + b.largura && b.x < a.x + a.largura && a.y < b.y + b.altura && b.y < a.y + a.altura
const area = (c: Caixa): number => c.largura * c.altura
const centro = (c: Caixa): { x: number; y: number } => ({ x: c.x + c.largura / 2, y: c.y + c.altura / 2 })
const andar = (c: Caixa, dx: number, dy: number): Caixa => ({ ...c, x: c.x + dx, y: c.y + dy })

export function envolver(caixas: readonly Caixa[]): Caixa {
  const x = Math.min(...caixas.map((c) => c.x))
  const y = Math.min(...caixas.map((c) => c.y))
  return { x, y, largura: Math.max(...caixas.map((c) => c.x + c.largura)) - x, altura: Math.max(...caixas.map((c) => c.y + c.altura)) - y }
}

/**
 * Quem o "Organizar" arruma: um bloco = o esquema inteiro ligado a ele; varios = os escolhidos; um frame = o que esta
 * ligado por setas dentro dele; nada escolhido = tudo que tem seta. Frame, bloco travado e ramo guardado ficam.
 */
export function alvoDoArranjo(doc: DocumentoBlocos, escolhidos: readonly string[]): string[] {
  const porId = new Map(doc.blocos.map((b) => [b.id, b]))
  const blocos = escolhidos.flatMap((id) => porId.get(id) ?? [])
  const frames = blocos.filter((b) => b.tipo === 'frame')
  const soltos = blocos.filter((b) => b.tipo !== 'frame')
  const comSeta = new Set(doc.conectores.flatMap((c) => {
    const p = deParaBlocos(c)
    return p ? [p.de, p.para] : []
  }))
  const ids = new Set(soltos.length === 1 && frames.length === 0 ? esquemaDe(doc, soltos[0]!.id) : soltos.map((b) => b.id))
  for (const b of doc.blocos) {
    if (comSeta.has(b.id) && (blocos.length === 0 || frames.some((f) => contem(f.caixa, b.caixa)))) ids.add(b.id)
  }
  const fora = ocultos(doc)
  return doc.blocos.filter((b) => ids.has(b.id) && b.tipo !== 'frame' && !b.travado && !fora.has(b.id)).map((b) => b.id)
}

/** O estado da conta: as caixas vao mudando frame a frame. */
interface Mesa {
  doc: DocumentoBlocos
  caixa: Map<string, Caixa>
  fora: ReadonlySet<string>
  quadros: readonly Caixa[]
  desviou: boolean
}
const caixaDe = (m: Mesa, b: Bloco): Caixa => m.caixa.get(b.id) ?? b.caixa

/** Os frames que contem o bloco, do menor para o maior. */
function framesDe(m: Mesa, b: Bloco): Bloco[] {
  return m.doc.blocos
    .filter((f) => f.tipo === 'frame' && f.id !== b.id && contem(f.caixa, b.caixa))
    .sort((x, y) => area(x.caixa) - area(y.caixa))
}

function levar(m: Mesa, ids: Iterable<string>, dx: number, dy: number): void {
  const alvo = new Set(ids)
  for (const b of m.doc.blocos) if (alvo.has(b.id)) m.caixa.set(b.id, andar(caixaDe(m, b), dx, dy))
}

/** O frame cresce para caber o esquema; se isso cobrir algo de fora, ele vai inteiro para um lugar livre. */
function crescerFrames(m: Mesa, frames: Bloco[], dentro: Caixa): void {
  let caber = dentro
  frames.forEach((f, i) => {
    const antes = caixaDe(m, f)
    const cheia = envolver([antes, { x: antes.x, y: antes.y, largura: caber.x + caber.largura + MARGEM - antes.x, altura: caber.y + caber.altura + MARGEM - antes.y }])
    if (f.travado || (cheia.largura === antes.largura && cheia.altura === antes.altura)) return
    m.caixa.set(f.id, cheia)
    caber = cheia
    if (i < frames.length - 1) return
    const dele = new Set([f.id, ...m.doc.blocos.filter((b) => b.id !== f.id && contem(f.caixa, b.caixa)).map((b) => b.id)])
    const alheios = [...m.doc.blocos.filter((b) => !dele.has(b.id) && !m.fora.has(b.id)).map((b) => caixaDe(m, b)), ...m.quadros]
    if (!alheios.some((c) => cruzam(cheia, c) && !cruzam(antes, c))) return
    const livre = lugarLivre(alheios, cheia, cheia)
    levar(m, dele, livre.x - cheia.x, livre.y - cheia.y)
    m.desviou = true
  })
}

/** Lados e dobra no sentido do fluxo: a seta sai de um lado e chega no oposto, e a comprida desvia dos do meio. */
function ajeitar(m: Mesa, arestas: Array<ArestaEsquema & { invertida: boolean }>, passa: ReadonlyMap<string, { x: number; y: number }>, direcao: Direcao): SetaAjeitada[] {
  const porId = new Map(m.doc.blocos.map((b) => [b.id, b]))
  const lugar = (lado: 'cima' | 'baixo' | 'esquerda' | 'direita'): LugarNoBloco => ({ lado, em: 0.5 })
  return arestas.map((s) => {
    const [a, b] = [centro(caixaDe(m, porId.get(s.de)!)), centro(caixaDe(m, porId.get(s.para)!))]
    const deitado = direcao !== 'baixo'
    const frente = deitado ? b.x >= a.x : b.y >= a.y
    const [sai, chega] = deitado ? [lugar('direita'), lugar('esquerda')] : [lugar('baixo'), lugar('cima')]
    const [de, para] = frente ? [sai, chega] : [chega, sai]
    const vaiEVolta = arestas.some((o) => o.id !== s.id && o.de === s.para && o.para === s.de)
    const p = passa.get(s.id)
    // no documento a seta pode estar escrita ao contrario do que se le: lados e dobra seguem o documento
    const [pa, pb] = s.invertida ? [b, a] : [a, b]
    const dobra = vaiEVolta ? { ao: 0.5, fora: 34 } : p ? dobraDoPonto(pa, pb, p, 14) : null
    return { id: s.id, de: s.invertida ? para : de, para: s.invertida ? de : para, dobra, auto: true }
  })
}

/** Os blocos de um mesmo frame (ou soltos na lousa). */
function arrumarGrupo(m: Mesa, blocos: Bloco[], frames: Bloco[], p: PedidoArranjo): SetaAjeitada[] {
  const ids = new Set(blocos.map((b) => b.id))
  const arestas = m.doc.conectores.flatMap((c) => {
    const l = deParaBlocos(c)
    return l && ids.has(l.de) && ids.has(l.para) ? [{ id: c.id, ...l, invertida: c.de.tipo === 'bloco' && c.de.id !== l.de }] : []
  })
  const comRotulo = m.doc.conectores.some((c) => c.rotulo && arestas.some((a) => a.id === c.id))
  const feito = organizar(blocos.map((b) => ({ id: b.id, largura: b.caixa.largura, altura: b.caixa.altura })), arestas, {
    direcao: p.direcao, vaoCamada: comRotulo ? 120 : 80, vao: VAO,
  })
  const cru = blocos.map((b) => ({ ...b.caixa, ...feito.lugar.get(b.id)! }))
  const tamanho = envolver(cru)
  const antes = envolver(blocos.map((b) => caixaDe(m, b)))
  const parado = blocos.find((b) => b.id === p.fixo)
  const preso = parado && feito.lugar.get(parado.id)
  let canto = parado && preso ? { x: parado.caixa.x - preso.x, y: parado.caixa.y - preso.y } : { x: antes.x, y: antes.y }
  const frame = frames[0]
  const f = frame && caixaDe(m, frame)
  // nunca para cima nem para a esquerda da moldura: ela so cresce para a direita e para baixo
  if (f) canto = { x: Math.max(canto.x, f.x + VAO), y: Math.max(canto.y, f.y + VAO) }
  const meus = new Set(frames.map((x) => x.id))
  const alheios = m.doc.blocos.filter((b) => !ids.has(b.id) && !meus.has(b.id) && !m.fora.has(b.id) && (!frame || contem(frame.caixa, b.caixa))).map((b) => caixaDe(m, b))
  const estorvo = frame ? alheios : [...alheios, ...m.quadros]
  const bate = (em: { x: number; y: number }): boolean => cru.some((c) => estorvo.some((o) => cruzam(andar(c, em.x, em.y), o)))
  if (bate(canto)) {
    const livre = lugarLivre(estorvo, canto, tamanho)
    canto = f && (livre.x < f.x || livre.y < f.y) ? { x: canto.x, y: Math.max(...estorvo.map((o) => o.y + o.altura)) + VAO } : livre
    m.desviou = true
  }
  blocos.forEach((b, i) => m.caixa.set(b.id, andar(cru[i]!, canto.x, canto.y)))
  const passa = new Map([...feito.passa].map(([id, q]) => [id, { x: q.x + canto.x, y: q.y + canto.y }]))
  const setas = ajeitar(m, arestas, passa, p.direcao)
  crescerFrames(m, frames, andar(tamanho, canto.x, canto.y))
  return setas
}

/** O arranjo pedido, ou null se nao ha dois blocos para arrumar. */
export function arranjar(doc: DocumentoBlocos, p: PedidoArranjo): Arranjo | null {
  const ids = new Set(p.ids)
  const m: Mesa = { doc, caixa: new Map(), fora: ocultos(doc), quadros: p.quadros ?? [], desviou: false }
  // cada frame arruma o que e dele: ninguem entra nem sai de um frame por causa do "Organizar"
  const grupos = new Map<string, { frames: Bloco[]; blocos: Bloco[] }>()
  for (const b of doc.blocos) {
    if (!ids.has(b.id) || b.tipo === 'frame') continue
    const frames = framesDe(m, b)
    const chave = frames[0]?.id ?? ''
    const g = grupos.get(chave)
    if (g) g.blocos.push(b)
    else grupos.set(chave, { frames, blocos: [b] })
  }
  const setas: SetaAjeitada[] = []
  for (const g of grupos.values()) if (g.blocos.length > 1) setas.push(...arrumarGrupo(m, g.blocos, g.frames, p))
  if (m.caixa.size === 0) return null
  const caixas = [...m.caixa].map(([id, c]) => ({ id, caixa: { ...c, x: Math.round(c.x), y: Math.round(c.y) } }))
  return { caixas: comRamos(doc, caixas), setas, desviou: m.desviou }
}

export function opsDoArranjo(a: Arranjo): Op[] {
  return [{ op: 'mover', caixas: a.caixas }, ...(a.setas.length > 0 ? [{ op: 'ajeitarSetas' as const, setas: a.setas }] : [])]
}

/** Mexer num bloco com o mouse solta as setas que o "Organizar" prendeu nele: elas voltam a escolher o lado sozinhas. */
export function opsSoltarSetas(doc: DocumentoBlocos, ids: Iterable<string>): Op[] {
  const mexidos = new Set(ids)
  const todos = (c: (typeof doc.conectores)[number]): boolean => [c.de, c.para].every((q) => q.tipo === 'bloco' && mexidos.has(q.id))
  const setas = doc.conectores
    .filter((c) => c.auto && [c.de, c.para].some((q) => q.tipo === 'bloco' && mexidos.has(q.id)) && !todos(c))
    .map((c): SetaAjeitada => ({ id: c.id, de: null, para: null, dobra: null, auto: false }))
  return setas.length > 0 ? [{ op: 'ajeitarSetas', setas }] : []
}
