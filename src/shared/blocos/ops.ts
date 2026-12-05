// Operacoes sobre o documento de blocos (T37.1): funcao pura, sem mutar nada. O main aplica e valida;
// a inversa volta na resposta para a tela montar o desfazer (F2).
import {
  LIMITES_BLOCOS,
  fonteDoBloco,
  type Bloco,
  type Caixa,
  type Conector,
  type Cor,
  type DocumentoBlocos,
  type Fonte,
  type TamanhoTexto,
  type TipoForma,
} from '../blocos'

export interface CamposConteudo {
  texto?: string
  cor?: Cor
  forma?: TipoForma
  borda?: Cor
  tamanho?: TamanhoTexto
  titulo?: string
  fonte?: Fonte
}

export type Op =
  | { op: 'criar'; bloco: Bloco }
  | { op: 'atualizar'; id: string; revBase: number; campos: CamposConteudo }
  | { op: 'mover'; caixas: Array<{ id: string; caixa: Caixa }> }
  | { op: 'remover'; ids: string[] }
  | { op: 'ordem'; zs: Array<{ id: string; z: number }> }
  | { op: 'ligar'; conector: Conector }
  | { op: 'desligar'; ids: string[] }

export interface Recusa {
  indice: number
  motivo: 'nao-existe' | 'rev-velha' | 'ja-existe' | 'limite'
  atual?: Bloco
}

type Chave = keyof CamposConteudo
/** Que campos de conteudo cada tipo de bloco tem. */
const CAMPOS_DO_TIPO: Record<Bloco['tipo'], readonly Chave[]> = {
  sticky: ['texto', 'cor', 'fonte'],
  forma: ['texto', 'cor', 'forma', 'borda', 'fonte'],
  texto: ['texto', 'tamanho', 'fonte'],
  frame: ['titulo', 'cor'],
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

function atualizar(doc: DocumentoBlocos, id: string, revBase: number, campos: CamposConteudo): Passo {
  const atual = doc.blocos.find((b) => b.id === id)
  if (!atual) return { doc, inversas: [], recusa: { motivo: 'nao-existe' } }
  if (atual.rev !== revBase) return { doc, inversas: [], recusa: { motivo: 'rev-velha', atual } }
  const velho: Record<string, unknown> = {}
  const novo: Record<string, unknown> = {}
  const registro = atual as unknown as Record<string, unknown>
  for (const chave of CAMPOS_DO_TIPO[atual.tipo]) {
    const valor = campos[chave]
    // fonte ausente vale a padrao do tipo: a inversa leva o valor explicito (um `undefined` seria ignorado)
    const antes = chave === 'fonte' ? fonteDoBloco(atual) : registro[chave]
    if (valor === undefined || antes === valor) continue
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

const pontaExiste = (doc: DocumentoBlocos, p: Conector['de']): boolean =>
  p.tipo === 'quadro' || doc.blocos.some((b) => b.id === p.id)

function ligar(doc: DocumentoBlocos, conector: Conector): Passo {
  if (doc.conectores.some((c) => c.id === conector.id)) return { doc, inversas: [], recusa: { motivo: 'ja-existe' } }
  if (!pontaExiste(doc, conector.de) || !pontaExiste(doc, conector.para)) {
    return { doc, inversas: [], recusa: { motivo: 'nao-existe' } }
  }
  if (doc.conectores.length >= LIMITES_BLOCOS.conectores) return { doc, inversas: [], recusa: { motivo: 'limite' } }
  return { doc: { ...doc, conectores: [...doc.conectores, conector] }, inversas: [{ op: 'desligar', ids: [conector.id] }] }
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

type Aplicador = (doc: DocumentoBlocos, op: never) => Passo
const APLICADORES: { [K in Op['op']]: (doc: DocumentoBlocos, op: Extract<Op, { op: K }>) => Passo } = {
  criar: (d, o) => criar(d, o.bloco),
  atualizar: (d, o) => atualizar(d, o.id, o.revBase, o.campos),
  mover: (d, o) => mover(d, o.caixas),
  remover: (d, o) => remover(d, o.ids),
  ordem: (d, o) => ordem(d, o.zs),
  ligar: (d, o) => ligar(d, o.conector),
  desligar: (d, o) => desligar(d, o.ids),
}

/**
 * Aplica as operacoes na ordem, sem mutar `doc`. Operacao recusada nao para as outras. `inversas` vem na
 * ordem de desfazer: o que desfaz a ultima operacao vem primeiro.
 */
export function aplicarOps(
  doc: DocumentoBlocos,
  ops: Op[],
): { doc: DocumentoBlocos; inversas: Op[]; recusadas: Recusa[] } {
  let atual = doc
  const grupos: Op[][] = []
  const recusadas: Recusa[] = []
  ops.forEach((op, indice) => {
    const passo = (APLICADORES[op.op] as Aplicador)(atual, op as never)
    if (passo.recusa) recusadas.push({ indice, ...passo.recusa })
    else {
      atual = passo.doc
      grupos.push(passo.inversas)
    }
  })
  return { doc: atual, inversas: grupos.reverse().flat(), recusadas }
}
