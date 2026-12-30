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
  type DesenhoPonta,
  type Dobra,
  type DocumentoBlocos,
  type Espessura,
  type Etiqueta,
  type Fonte,
  type Ponta,
  type TamanhoTexto,
  type TipoForma,
  type Traco,
} from '../blocos'
import { contornoDoBloco } from './contorno'
import { ligacaoProibida, religado } from './conector'
import { negritoDoBloco } from './letra'
import { ajeitarSetas, iguais, virarBloco, type SetaAjeitada } from './opsExtras'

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
  caber?: boolean
  etiquetas?: Etiqueta[]
  /** '' = sem grupo. */
  grupo?: string
  travado?: boolean
  recolhido?: boolean
  soFrente?: boolean
  soltos?: number
  bordaTraco?: Traco
  bordaEspessura?: Espessura
}

/** Campos da linha que o menu e as alcas mudam (T39.1). `rotulo: ''` apaga o rotulo; `dobra: null` endireita. */
export type CamposConector = Partial<Pick<Conector, 'cor' | 'estilo' | 'traco' | 'setas' | 'espessura' | 'letra'>> & { rotulo?: string; dobra?: Dobra | null; pontaDe?: DesenhoPonta; pontaPara?: DesenhoPonta }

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
  /** Troca o tipo (sticky, forma, texto) sem perder id, lugar nem setas (Fatia 53). */
  | { op: 'virar'; id: string; revBase: number; bloco: Bloco }
  /** Lados e dobra de muitas setas de uma vez: o "Organizar" (Fatia 53). */
  | { op: 'ajeitarSetas'; setas: SetaAjeitada[] }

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
  sticky: ['texto', 'cor', 'fonte', 'escala', 'negrito', 'alinhar', 'caber', 'etiquetas', 'grupo', 'travado', 'recolhido', 'soFrente', 'soltos'],
  forma: ['texto', 'cor', 'forma', 'borda', 'vazada', 'fonte', 'escala', 'negrito', 'alinhar', 'caber', 'etiquetas', 'grupo', 'travado', 'recolhido', 'soFrente', 'soltos', 'bordaTraco', 'bordaEspessura'],
  texto: ['texto', 'tamanho', 'fonte', 'escala', 'negrito', 'alinhar', 'etiquetas', 'grupo', 'travado', 'recolhido', 'soFrente', 'soltos'],
  frame: ['titulo', 'cor', 'escala', 'alinhar', 'grupo', 'travado', 'bordaTraco', 'bordaEspessura'],
}

/** Campos da Fatia 53 e o que vale sem eles: o valor padrao sai do documento em vez de ficar escrito. */
const PADRAO: Partial<Record<Chave, unknown>> = { caber: false, etiquetas: [], grupo: '', travado: false, recolhido: false, soFrente: false, soltos: 0 }
/** Arrumacao da lousa: mudar isto nao faz o agente perder a vez (o `rev` fica). */
const SEM_REV: ReadonlySet<string> = new Set(['grupo', 'travado', 'recolhido', 'soFrente', 'soltos'])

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

/** O valor de um campo agora. Ausente vale o padrao, escrito: na inversa, um `undefined` seria ignorado. */
function valorDe(b: Bloco, chave: Chave): unknown {
  if (chave === 'fonte') return fonteDoBloco(b)
  if (chave === 'negrito') return negritoDoBloco(b)
  if (chave === 'alinhar') return b.alinhar ?? ALINHAR_PADRAO[b.tipo]
  if (chave === 'bordaTraco') return contornoDoBloco(b)?.traco
  if (chave === 'bordaEspessura') return contornoDoBloco(b)?.espessura
  const gravado = (b as unknown as Record<string, unknown>)[chave]
  if (chave === 'escala') return gravado ?? 1
  if (chave === 'vazada') return gravado ?? false
  return gravado ?? PADRAO[chave]
}

function atualizar(doc: DocumentoBlocos, id: string, revBase: number, campos: CamposConteudo): Passo {
  const atual = doc.blocos.find((b) => b.id === id)
  if (!atual) return { doc, inversas: [], recusa: { motivo: 'nao-existe' } }
  // so arrumacao (grupo, trava, ramo) nao briga com quem escreveu no meio tempo
  const soArrumacao = Object.entries(campos).every(([c, v]) => v === undefined || SEM_REV.has(c))
  if (!soArrumacao && atual.rev !== revBase) return { doc, inversas: [], recusa: { motivo: 'rev-velha', atual } }
  const velho: Record<string, unknown> = {}
  const novo: Record<string, unknown> = {}
  for (const chave of CAMPOS_DO_TIPO[atual.tipo]) {
    const valor = campos[chave]
    const antes = valorDe(atual, chave)
    // o tamanho muda junto: o negrito que vinha so do "titulo" precisa ficar escrito
    const escrever = chave === 'negrito' && novo.tamanho !== undefined
    if (valor === undefined || (!escrever && iguais(antes, valor))) continue
    velho[chave] = antes
    novo[chave] = valor
  }
  if (Object.keys(novo).length === 0) return { doc, inversas: [] }
  const rev = Object.keys(novo).every((c) => SEM_REV.has(c)) ? atual.rev : atual.rev + 1
  const depois = { ...atual, ...novo, rev } as Bloco
  for (const chave of Object.keys(novo) as Chave[]) if (chave in PADRAO && iguais(novo[chave], PADRAO[chave])) delete (depois as unknown as Record<string, unknown>)[chave]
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

const CAMPOS_CONECTOR = ['cor', 'estilo', 'traco', 'setas', 'rotulo', 'espessura', 'letra', 'dobra', 'pontaDe', 'pontaPara'] as const

/** O valor de agora de um campo, com a ausencia escrita: sem rotulo = '', sem espessura = media, sem dobra = null. */
function campoDoConector(c: Conector, chave: (typeof CAMPOS_CONECTOR)[number]): unknown {
  if (chave === 'rotulo') return c.rotulo ?? ''
  if (chave === 'espessura') return c.espessura ?? 'media'
  if (chave === 'letra') return c.letra ?? 'p'
  if (chave === 'dobra') return c.dobra ?? null
  if (chave === 'pontaDe' || chave === 'pontaPara') return c[chave] ?? 'seta'
  return c[chave]
}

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
    if (valor === undefined || iguais(valor, antes)) continue
    velho[chave] = antes
    if (valor === '' || valor === null) delete depois[chave]
    else depois[chave] = valor
  }
  if (Object.keys(velho).length === 0) return { doc, inversas: [] }
  // curvada a mao, a seta nao volta sozinha quando um bloco se mexe
  if ('dobra' in velho) delete depois.auto
  return {
    doc: { ...doc, conectores: doc.conectores.map((c) => (c.id === id ? (depois as unknown as Conector) : c)) },
    inversas: [{ op: 'ajustarConector', id, campos: velho as CamposConector }],
  }
}

function virar(doc: DocumentoBlocos, id: string, revBase: number, bloco: Bloco): Passo {
  const atual = doc.blocos.find((b) => b.id === id)
  const depois = atual && virarBloco(atual, bloco)
  if (!atual || !depois) return { doc, inversas: [], recusa: { motivo: 'nao-existe' } }
  if (atual.rev !== revBase) return { doc, inversas: [], recusa: { motivo: 'rev-velha', atual } }
  return {
    doc: { ...doc, blocos: doc.blocos.map((b) => (b.id === id ? depois : b)) },
    inversas: [{ op: 'virar', id, revBase: depois.rev, bloco: atual }],
  }
}

function ajeitar(doc: DocumentoBlocos, setas: SetaAjeitada[]): Passo {
  const { conectores, antes } = ajeitarSetas(doc.conectores, setas)
  return { doc: antes.length > 0 ? { ...doc, conectores } : doc, inversas: antes.length > 0 ? [{ op: 'ajeitarSetas', setas: antes }] : [] }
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
  virar: (d, o) => virar(d, o.id, o.revBase, o.bloco),
  ajeitarSetas: (d, o) => ajeitar(d, o.setas),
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
