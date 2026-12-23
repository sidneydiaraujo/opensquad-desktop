// Operacoes sobre o documento de blocos (T37.1): funcao pura, sem mutar nada. O main aplica e valida;
// a inversa volta na resposta para a tela montar o desfazer (F2).
import {
  ALINHAR_PADRAO,
  LIMITES_BLOCOS,
  fonteDoBloco,
  type Alinhamento,
  type Bloco,
  type Caixa,
  type Conector,
  type Cor,
  type Dobra,
  type DocumentoBlocos,
  type Fonte,
  type Ponta,
  type TamanhoTexto,
  type TipoForma,
} from '../blocos'
import { ligacaoProibida, religado } from './conector'
import { negritoDoBloco } from './letra'

export interface CamposConteudo {
  texto?: string
  cor?: Cor
  forma?: TipoForma
  borda?: Cor
  tamanho?: TamanhoTexto
  titulo?: string
  fonte?: Fonte
  escala?: number
  negrito?: boolean
  vazada?: boolean
  alinhar?: Alinhamento
}

/** Campos da linha que o menu e as alcas mudam (T39.1). `rotulo: ''` apaga o rotulo; `dobra: null` endireita. */
export type CamposConector = Partial<Pick<Conector, 'cor' | 'estilo' | 'traco' | 'setas' | 'espessura' | 'letra'>> & { rotulo?: string; dobra?: Dobra | null }

export type Op =
  | { op: 'criar'; bloco: Bloco }
  | { op: 'atualizar'; id: string; revBase: number; campos: CamposConteudo }
  | { op: 'mover'; caixas: Array<{ id: string; caixa: Caixa }> }
  | { op: 'remover'; ids: string[] }
  | { op: 'ordem'; zs: Array<{ id: string; z: number }> }
  | { op: 'ligar'; conector: Conector }
  | { op: 'desligar'; ids: string[] }
  | { op: 'ajustarConector'; id: string; campos: CamposConector }
  | { op: 'religar'; id: string; de?: Ponta; para?: Ponta }

/** quadros: ids dos quadros que existem. Sem ele (tela), ponta-quadro vale sempre (o main ja decidiu). */
export interface ContextoOps {
  quadros?: ReadonlySet<string>
}

export interface Recusa {
  indice: number
  motivo: 'nao-existe' | 'rev-velha' | 'ja-existe' | 'limite'
  atual?: Bloco
}

type Chave = keyof CamposConteudo
/** Que campos de conteudo cada tipo de bloco tem. */
export const CAMPOS_DO_TIPO: Record<Bloco['tipo'], readonly Chave[]> = {
  sticky: ['texto', 'cor', 'fonte', 'escala', 'negrito', 'alinhar'],
  forma: ['texto', 'cor', 'forma', 'borda', 'vazada', 'fonte', 'escala', 'negrito', 'alinhar'],
  texto: ['texto', 'tamanho', 'fonte', 'escala', 'negrito', 'alinhar'],
  frame: ['titulo', 'cor', 'escala', 'alinhar'],
}

interface Passo {
  doc: DocumentoBlocos
  inversas: Op[]
  recusa?: Omit<Recusa, 'indice'>
}

const mesmaCaixa = (a: Caixa, b: Caixa): boolean =>
  a.x === b.x && a.y === b.y && a.largura === b.largura && a.altura === b.altura

function criar(doc: DocumentoBlocos, bloco: Bloco): Passo {
  if (doc.blocos.some((b) => b.id === bloco.id)) return { doc, inversas: [], recusa: { motivo: 'ja-existe' } }
  if (doc.blocos.length >= LIMITES_BLOCOS.blocos) return { doc, inversas: [], recusa: { motivo: 'limite' } }
  return { doc: { ...doc, blocos: [...doc.blocos, bloco] }, inversas: [{ op: 'remover', ids: [bloco.id] }] }
}

/** Valor simples por igualdade; o alinhamento (objeto) pelos dois eixos. */
function iguais(a: unknown, b: unknown): boolean {
  if (typeof a === 'object' && a !== null && typeof b === 'object' && b !== null) {
    const x = a as Record<string, unknown>
    const y = b as Record<string, unknown>
    return x.h === y.h && x.v === y.v
  }
  return a === b
}

function atualizar(doc: DocumentoBlocos, id: string, revBase: number, campos: CamposConteudo): Passo {
  const atual = doc.blocos.find((b) => b.id === id)
  if (!atual) return { doc, inversas: [], recusa: { motivo: 'nao-existe' } }
  if (atual.rev !== revBase) return { doc, inversas: [], recusa: { motivo: 'rev-velha', atual } }
  const velho: Record<string, unknown> = {}
  const novo: Record<string, unknown> = {}
  const registro = atual as unknown as Record<string, unknown>
  for (const chave of CAMPOS_DO_TIPO[atual.tipo]) {
    const valor = campos[chave]
    // fonte, escala e alinhar ausentes valem a padrao: a inversa leva o valor explicito (um `undefined` seria ignorado)
    const antes =
      chave === 'fonte' ? fonteDoBloco(atual)
      : chave === 'escala' ? (registro.escala ?? 1)
      : chave === 'negrito' ? negritoDoBloco(atual)
      : chave === 'vazada' ? (registro.vazada ?? false)
      : chave === 'alinhar' ? (atual.alinhar ?? ALINHAR_PADRAO[atual.tipo])
      : registro[chave]
    // o tamanho muda junto: o negrito que vinha so do "titulo" precisa ficar escrito
    const escrever = chave === 'negrito' && novo.tamanho !== undefined
    if (valor === undefined || (!escrever && iguais(antes, valor))) continue
    velho[chave] = antes
    novo[chave] = valor
  }
  if (Object.keys(novo).length === 0) return { doc, inversas: [] }
  const depois = { ...atual, ...novo, rev: atual.rev + 1 } as Bloco
  return {
    doc: { ...doc, blocos: doc.blocos.map((b) => (b.id === id ? depois : b)) },
    // a inversa tambem sobe o rev: ele so cresce, para um atualizar velho nunca passar por cima de um novo
    inversas: [{ op: 'atualizar', id, revBase: depois.rev, campos: velho as CamposConteudo }],
  }
}

function mover(doc: DocumentoBlocos, caixas: Array<{ id: string; caixa: Caixa }>): Passo {
  const porId = new Map(caixas.map((c) => [c.id, c.caixa]))
  const antes: Array<{ id: string; caixa: Caixa }> = []
  const blocos = doc.blocos.map((b) => {
    const nova = porId.get(b.id)
    if (!nova || mesmaCaixa(nova, b.caixa)) return b
    antes.push({ id: b.id, caixa: b.caixa })
    return { ...b, caixa: nova } as Bloco
  })
  const existe = caixas.some((c) => doc.blocos.some((b) => b.id === c.id))
  if (!existe) return { doc, inversas: [], recusa: { motivo: 'nao-existe' } }
  if (antes.length === 0) return { doc, inversas: [] }
  return { doc: { ...doc, blocos }, inversas: [{ op: 'mover', caixas: antes }] }
}

function ordem(doc: DocumentoBlocos, zs: Array<{ id: string; z: number }>): Passo {
  const porId = new Map(zs.map((c) => [c.id, c.z]))
  const antes: Array<{ id: string; z: number }> = []
  const blocos = doc.blocos.map((b) => {
    const z = porId.get(b.id)
    if (z === undefined || z === b.z) return b
    antes.push({ id: b.id, z: b.z })
    return { ...b, z } as Bloco
  })
  if (!zs.some((c) => doc.blocos.some((b) => b.id === c.id))) return { doc, inversas: [], recusa: { motivo: 'nao-existe' } }
  if (antes.length === 0) return { doc, inversas: [] }
  return { doc: { ...doc, blocos }, inversas: [{ op: 'ordem', zs: antes }] }
}

const tocaBloco = (c: Conector, ids: Set<string>): boolean =>
  (c.de.tipo === 'bloco' && ids.has(c.de.id)) || (c.para.tipo === 'bloco' && ids.has(c.para.id))

function remover(doc: DocumentoBlocos, ids: string[]): Passo {
  const alvo = new Set(ids)
  const saem = doc.blocos.filter((b) => alvo.has(b.id))
  if (saem.length === 0) return { doc, inversas: [], recusa: { motivo: 'nao-existe' } }
  const ids2 = new Set(saem.map((b) => b.id))
  const conectoresSaem = doc.conectores.filter((c) => tocaBloco(c, ids2))
  return {
    doc: {
      ...doc,
      blocos: doc.blocos.filter((b) => !ids2.has(b.id)),
      conectores: doc.conectores.filter((c) => !tocaBloco(c, ids2)),
    },
    inversas: [
      ...saem.map((bloco): Op => ({ op: 'criar', bloco })),
      ...conectoresSaem.map((conector): Op => ({ op: 'ligar', conector })),
    ],
  }
}

function pontaExiste(doc: DocumentoBlocos, p: Conector['de'], ctx: ContextoOps): boolean {
  if (p.tipo === 'livre') return true
  if (p.tipo === 'quadro') return !ctx.quadros || ctx.quadros.has(p.id)
  return doc.blocos.some((b) => b.id === p.id)
}

const cabe = (doc: DocumentoBlocos, c: Conector, ctx: ContextoOps): boolean =>
  !ligacaoProibida(c.de, c.para) && pontaExiste(doc, c.de, ctx) && pontaExiste(doc, c.para, ctx)

function ligar(doc: DocumentoBlocos, conector: Conector, ctx: ContextoOps): Passo {
  if (doc.conectores.some((c) => c.id === conector.id)) return { doc, inversas: [], recusa: { motivo: 'ja-existe' } }
  if (!cabe(doc, conector, ctx)) return { doc, inversas: [], recusa: { motivo: 'nao-existe' } }
  if (doc.conectores.length >= LIMITES_BLOCOS.conectores) return { doc, inversas: [], recusa: { motivo: 'limite' } }
  return { doc: { ...doc, conectores: [...doc.conectores, conector] }, inversas: [{ op: 'desligar', ids: [conector.id] }] }
}

/** Troca uma ponta (ou as duas) sem perder a aparencia. A inversa devolve a seta inteira, com o dono de antes. */
function religar(doc: DocumentoBlocos, id: string, novas: { de?: Ponta; para?: Ponta }, ctx: ContextoOps): Passo {
  const atual = doc.conectores.find((c) => c.id === id)
  const novo = atual && religado(atual, novas)
  if (!novo || !cabe(doc, novo, ctx)) return { doc, inversas: [], recusa: { motivo: 'nao-existe' } }
  return {
    doc: { ...doc, conectores: doc.conectores.map((c) => (c.id === id ? novo : c)) },
    inversas: [{ op: 'desligar', ids: [id] }, { op: 'ligar', conector: atual }],
  }
}

function desligar(doc: DocumentoBlocos, ids: string[]): Passo {
  const alvo = new Set(ids)
  const saem = doc.conectores.filter((c) => alvo.has(c.id))
  if (saem.length === 0) return { doc, inversas: [], recusa: { motivo: 'nao-existe' } }
  return {
    doc: { ...doc, conectores: doc.conectores.filter((c) => !alvo.has(c.id)) },
    inversas: saem.map((conector): Op => ({ op: 'ligar', conector })),
  }
}

const CAMPOS_CONECTOR = ['cor', 'estilo', 'traco', 'setas', 'rotulo', 'espessura', 'letra', 'dobra'] as const

/** O valor de agora de um campo, com a ausencia escrita: sem rotulo = '', sem espessura = media, sem dobra = null. */
function campoDoConector(c: Conector, chave: (typeof CAMPOS_CONECTOR)[number]): unknown {
  if (chave === 'rotulo') return c.rotulo ?? ''
  if (chave === 'espessura') return c.espessura ?? 'media'
  if (chave === 'letra') return c.letra ?? 'p'
  if (chave === 'dobra') return c.dobra ?? null
  return c[chave]
}

const mesmaDobra = (a: unknown, b: unknown): boolean =>
  !!a && !!b && typeof a === 'object' && typeof b === 'object' && (a as Dobra).ao === (b as Dobra).ao && (a as Dobra).fora === (b as Dobra).fora

function ajustarConector(doc: DocumentoBlocos, id: string, campos: CamposConector): Passo {
  const atual = doc.conectores.find((c) => c.id === id)
  if (!atual) return { doc, inversas: [], recusa: { motivo: 'nao-existe' } }
  if (campos.rotulo !== undefined && campos.rotulo.length > LIMITES_BLOCOS.letras.rotulo) {
    return { doc, inversas: [], recusa: { motivo: 'limite' } }
  }
  const velho: Record<string, unknown> = {}
  const depois: Record<string, unknown> = { ...atual }
  for (const chave of CAMPOS_CONECTOR) {
    const valor = campos[chave]
    const antes = campoDoConector(atual, chave)
    if (valor === undefined || valor === antes || mesmaDobra(valor, antes)) continue
    velho[chave] = antes
    if (valor === '' || valor === null) delete depois[chave]
    else depois[chave] = valor
  }
  if (Object.keys(velho).length === 0) return { doc, inversas: [] }
  return {
    doc: { ...doc, conectores: doc.conectores.map((c) => (c.id === id ? (depois as unknown as Conector) : c)) },
    inversas: [{ op: 'ajustarConector', id, campos: velho as CamposConector }],
  }
}

type Aplicador = (doc: DocumentoBlocos, op: never, ctx: ContextoOps) => Passo
const APLICADORES: { [K in Op['op']]: (doc: DocumentoBlocos, op: Extract<Op, { op: K }>, ctx: ContextoOps) => Passo } = {
  criar: (d, o) => criar(d, o.bloco),
  atualizar: (d, o) => atualizar(d, o.id, o.revBase, o.campos),
  mover: (d, o) => mover(d, o.caixas),
  remover: (d, o) => remover(d, o.ids),
  ordem: (d, o) => ordem(d, o.zs),
  ligar: (d, o, ctx) => ligar(d, o.conector, ctx),
  desligar: (d, o) => desligar(d, o.ids),
  ajustarConector: (d, o) => ajustarConector(d, o.id, o.campos),
  religar: (d, o, ctx) => religar(d, o.id, o, ctx),
}

/**
 * Aplica as operacoes na ordem, sem mutar `doc`. Operacao recusada nao para as outras. `inversas` vem na
 * ordem de desfazer: o que desfaz a ultima operacao vem primeiro.
 */
export function aplicarOps(
  doc: DocumentoBlocos,
  ops: Op[],
  contexto: ContextoOps = {},
): { doc: DocumentoBlocos; inversas: Op[]; recusadas: Recusa[] } {
  let atual = doc
  const grupos: Op[][] = []
  const recusadas: Recusa[] = []
  ops.forEach((op, indice) => {
    const passo = (APLICADORES[op.op] as Aplicador)(atual, op as never, contexto)
    if (passo.recusa) recusadas.push({ indice, ...passo.recusa })
    else {
      atual = passo.doc
      grupos.push(passo.inversas)
    }
  })
  return { doc: atual, inversas: grupos.reverse().flat(), recusadas }
}
