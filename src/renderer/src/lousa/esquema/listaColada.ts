// A lista colada vira blocos (Fatia 53): um sticky por linha, um esquema ligado pelo recuo ou um bloco so. Puro.
import type { Bloco, Caixa, Cor, DocumentoBlocos } from '../../../../shared/blocos'
import { LIMITES_BLOCOS } from '../../../../shared/blocos'
import { envolver } from '../../../../shared/blocos/arranjo'
import { conectorPadrao } from '../../../../shared/blocos/conector'
import type { ItemLista } from '../../../../shared/blocos/lista'
import type { Op } from '../../../../shared/blocos/ops'
import { ajeitarSetas } from '../../../../shared/blocos/opsExtras'
import { organizar } from '../../../../shared/blocos/organizar'
import { lugarLivre } from '../../../../shared/lugar'
import { estorvos, zAcima } from './lugares'

export type ComoColar = 'esquema' | 'stickies' | 'um'

const CORES_NIVEL: readonly Cor[] = ['azul', 'verde', 'rosa', 'laranja', 'roxo', 'amarelo']

export interface PedidoLista {
  doc: DocumentoBlocos
  quadros: readonly Caixa[]
  itens: readonly ItemLista[]
  /** O texto como veio, para o "bloco so". */
  texto: string
  como: ComoColar
  /** Centro da vista, na lousa. */
  em: { x: number; y: number }
  novoId(): string
}

/** Os blocos em volta de 0,0; quem chama leva para um lugar livre. */
function montar({ itens, texto, como, novoId, doc }: PedidoLista): { blocos: Bloco[]; ligar: Op[] } {
  const z = zAcima(doc)
  const base = (i: number, caixa: Caixa) => ({ id: novoId(), z: z + i, rev: 0, origem: { de: 'usuario' as const }, caixa })
  if (como === 'um') {
    const altura = Math.min(700, texto.split('\n').length * 22 + 24)
    return { blocos: [{ ...base(0, { x: 0, y: 0, largura: 380, altura }), tipo: 'texto', tamanho: 'm', texto: texto.slice(0, LIMITES_BLOCOS.letras.texto) }], ligar: [] }
  }
  if (como === 'stickies') {
    const colunas = Math.ceil(Math.sqrt(itens.length * 1.6))
    const lugar = (i: number): Caixa => ({ x: (i % colunas) * 200, y: Math.floor(i / colunas) * 150, largura: 180, altura: 130 })
    return { blocos: itens.map((it, i): Bloco => ({ ...base(i, lugar(i)), tipo: 'sticky', cor: 'amarelo', caber: true, texto: it.texto.slice(0, LIMITES_BLOCOS.letras.sticky) })), ligar: [] }
  }
  const nivel: number[] = []
  itens.forEach((it) => nivel.push(it.pai === null ? 0 : nivel[it.pai]! + 1))
  const blocos = itens.map((it, i): Bloco => {
    const cor = CORES_NIVEL[nivel[i]! % CORES_NIVEL.length]!
    const topo = nivel[i] === 0 ? { negrito: true, escala: 1.286 } : {}
    return { ...base(i, { x: 0, y: 0, largura: 190, altura: 56 }), tipo: 'forma', forma: 'arredondado', cor, borda: cor, caber: true, texto: it.texto.slice(0, LIMITES_BLOCOS.letras.forma), ...topo }
  })
  const setas = itens.flatMap((it, i) => (it.pai === null ? [] : [conectorPadrao(novoId(), { tipo: 'bloco', id: blocos[it.pai]!.id }, { tipo: 'bloco', id: blocos[i]!.id })]))
  const arestas = setas.map((s) => ({ id: s.id, de: (s.de as { id: string }).id, para: (s.para as { id: string }).id }))
  const { lugar } = organizar(blocos.map((b) => ({ id: b.id, largura: 190, altura: 56 })), arestas, { vaoCamada: 80, vao: 28 })
  const presas = ajeitarSetas(setas, setas.map((s) => ({ id: s.id, de: { lado: 'direita', em: 0.5 }, para: { lado: 'esquerda', em: 0.5 }, dobra: null, auto: true }))).conectores
  return { blocos: blocos.map((b): Bloco => ({ ...b, caixa: { ...b.caixa, ...lugar.get(b.id)! } })), ligar: presas.map((conector): Op => ({ op: 'ligar', conector })) }
}

/** As ops da colagem, no centro da vista ou no lugar livre mais perto (nunca em cima de outro bloco nem de terminal). */
export function opsDaLista(p: PedidoLista): { ops: Op[]; ids: string[]; caixa: Caixa } {
  const { blocos, ligar } = montar(p)
  const t = envolver(blocos.map((b) => b.caixa))
  const frames = p.doc.blocos.filter((b) => b.tipo === 'frame').map((b) => b.caixa)
  const livre = lugarLivre([...estorvos(p.doc, p.quadros), ...frames], { x: Math.round(p.em.x - t.largura / 2), y: Math.round(p.em.y - t.altura / 2) }, t)
  const no = blocos.map((b): Bloco => ({ ...b, caixa: { ...b.caixa, x: b.caixa.x - t.x + livre.x, y: b.caixa.y - t.y + livre.y } }))
  return { ops: [...no.map((bloco): Op => ({ op: 'criar', bloco })), ...ligar], ids: no.map((b) => b.id), caixa: { ...t, ...livre } }
}
