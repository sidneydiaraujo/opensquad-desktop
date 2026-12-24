// O "+" no meio da seta (Fatia 53): um bloco entra entre os dois e o que vem depois se afasta. Puro.
import type { Bloco, Caixa, Conector } from '../../../../shared/blocos'
import type { Op } from '../../../../shared/blocos/ops'
import { comRamos, filhosDeCada } from '../../../../shared/blocos/ramos'
import { opsSoltarSetas } from '../../../../shared/blocos/arranjo'
import { lugarLivre } from '../../../../shared/lugar'
import { cobre, crescerPara, estorvos, zAcima } from './lugares'
import { comManter, type Ids, type Mesa } from './teclado'

const TAMANHO = { largura: 180, altura: 80 }
/** Espaco que sobra dos dois lados do bloco novo, somado: cabe a seta com um rotulo curto. */
const RESPIRO = 130

const noMeio = (a: Caixa, b: Caixa): { x: number; y: number } => ({
  x: (a.x + a.largura / 2 + b.x + b.largura / 2) / 2 - TAMANHO.largura / 2,
  y: (a.y + a.altura / 2 + b.y + b.altura / 2) / 2 - TAMANHO.altura / 2,
})

interface Encaixe {
  caixa: Caixa
  mover: Array<{ id: string; caixa: Caixa }>
}

/** Empurra `b` e quem vem depois dele o bastante para o novo caber na linha entre os dois. */
function empurrar(m: Mesa, a: Bloco, b: Bloco): Encaixe | null {
  const porId = new Map(m.doc.blocos.map((x) => [x.id, x]))
  const [ca, cb] = [a.caixa, b.caixa]
  const deitado = Math.abs(cb.x + cb.largura / 2 - ca.x - ca.largura / 2) >= Math.abs(cb.y + cb.altura / 2 - ca.y - ca.altura / 2)
  const [pos, tam] = deitado ? (['x', 'largura'] as const) : (['y', 'altura'] as const)
  const frente = cb[pos] > ca[pos]
  const vao = frente ? cb[pos] - ca[pos] - ca[tam] : ca[pos] - cb[pos] - cb[tam]
  const falta = Math.max(0, TAMANHO[tam] + RESPIRO - vao)
  const filhos = filhosDeCada(m.doc.conectores)
  const depois = new Set([b.id])
  for (const i of depois) for (const f of filhos.get(i) ?? []) if (f !== a.id) depois.add(f)
  const levados = falta > 0 ? [...depois].flatMap((i) => porId.get(i) ?? []) : []
  if (levados.some((x) => x.travado || x.tipo === 'frame')) return null
  const passo = frente ? falta : -falta
  const mover = comRamos(m.doc, levados.map((x) => ({ id: x.id, caixa: { ...x.caixa, [pos]: x.caixa[pos] + passo } })))
  const inicio = frente ? ca[pos] + ca[tam] : cb[pos] + cb[tam] - falta
  const caixa = { ...TAMANHO, ...noMeio(ca, cb), [pos]: Math.round(inicio + (vao + falta - TAMANHO[tam]) / 2) }
  const parados = estorvos(m.doc, m.quadros, new Set(mover.map((x) => x.id)))
  const todas = [caixa, ...mover.map((x) => x.caixa)]
  // quem ja se cobria antes continua como estava; o que nao pode e passar a cobrir
  const novaBatida = parados.some((p) => cobre(caixa, p) || mover.some((x) => cobre(x.caixa, p) && !cobre(porId.get(x.id)!.caixa, p)))
  return novaBatida || crescerPara(m.doc, a, todas, m.quadros) === null ? null : { caixa, mover }
}

/** As ops do "+": o bloco nasce, a seta de antes chega nele e uma igual sai dele. A escrita e o desenho das pontas ficam. */
export function opsInserirNaSeta(m: Mesa, conectorId: string, ids: Ids): Op[] {
  const c = m.doc.conectores.find((x) => x.id === conectorId)
  const [de, para] = [c?.de, c?.para]
  const a = de?.tipo === 'bloco' && m.doc.blocos.find((b) => b.id === de.id)
  const b = para?.tipo === 'bloco' && m.doc.blocos.find((x) => x.id === para.id)
  if (!c || !a || !b) return []
  const encaixe = empurrar(m, a, b) ?? {
    caixa: { ...TAMANHO, ...lugarLivre(estorvos(m.doc, m.quadros), noMeio(a.caixa, b.caixa), TAMANHO) },
    mover: [],
  }
  const caixa = { ...encaixe.caixa, x: Math.round(encaixe.caixa.x), y: Math.round(encaixe.caixa.y) }
  const cor = a.tipo === 'forma' ? { cor: a.cor, borda: a.borda } : { cor: 'azul' as const, borda: 'azul' as const }
  const bloco: Bloco = { id: ids.bloco, tipo: 'forma', forma: 'arredondado', texto: '', ...cor, caber: true, caixa, z: zAcima(m.doc), rev: 0, origem: { de: 'usuario' } }
  const { dobra: _d, rotulo: _r, pontaDe: _p, auto: _a, letra: _l, ...igual } = c
  const segunda: Conector = { ...igual, id: ids.conector, de: { tipo: 'bloco', id: bloco.id }, para: { tipo: 'bloco', id: b.id }, origem: { de: 'usuario' } }
  const mexidos = encaixe.mover.map((x) => x.id)
  const ops: Op[] = [
    { op: 'criar', bloco },
    ...(encaixe.mover.length > 0 ? [{ op: 'mover' as const, caixas: encaixe.mover }] : []),
    ...(crescerPara(m.doc, a, [caixa, ...encaixe.mover.map((x) => x.caixa)], m.quadros) ?? []),
    ...opsSoltarSetas(m.doc, mexidos),
    { op: 'religar', id: c.id, de: { tipo: 'bloco', id: a.id }, para: { tipo: 'bloco', id: bloco.id } },
    { op: 'ajustarConector', id: c.id, campos: { dobra: null, pontaPara: 'seta' } },
    { op: 'ligar', conector: segunda },
  ]
  return comManter(m, ops, bloco.id)
}
