// `criar_blocos` (F6, T42.2): o pedido do agente vira ops de um lote so. Puro: o main da os quadros, o sorteio de ids
// e o lote. Regras na D81: o desenho nasce num frame (novo ou do proprio agente), em lugar livre, ligado ao quadro.
import {
  LIMITES_BLOCOS,
  TAMANHO_NOVO,
  type Alinhamento,
  type Bloco,
  type Caixa,
  type Conector,
  type Cor,
  type DocumentoBlocos,
  type Etiqueta,
  type Fonte,
  type OrigemBloco,
  type Ponta,
  type TamanhoTexto,
  type TipoBloco,
  type TipoForma,
} from '../../../shared/blocos'
import { conectorPadrao } from '../../../shared/blocos/conector'
import { camposDaLetra } from '../../../shared/blocos/letra'
import { aplicarOps, type Op } from '../../../shared/blocos/ops'
import type { Direcao } from '../../../shared/blocos/organizar'
import { semControles } from '../../../shared/digitar'
import { templatePorId } from '../../../shared/templates'
import { instanciar, tamanhoDo } from '../../../shared/templates/instanciar'
import type { Template } from '../../../shared/templates/tipo'
import { alcanceDoQuadro } from './alcance'
import { abaixoDoQueHa, ajeitarCriacao, comLugares } from './comOrganizar'
import { conferir } from './conferir'
import { cruzam, lugarLivre } from './lugar'

export { LIMITES_CRIAR } from './conferir'
/** Distancia entre a borda do frame e o ponto 0,0 que o agente usa. */
export const MARGEM_FRAME = 40
const FRAME_MINIMO = { largura: 400, altura: 300 }
export const TITULO_PADRAO = 'Do agente'

export interface BlocoPedido {
  ref: string
  tipo: TipoBloco
  texto?: string
  titulo?: string
  cor?: Cor
  forma?: TipoForma
  borda?: Cor
  fonte?: Fonte
  tamanho?: TamanhoTexto
  alinhar?: Alinhamento
  /** Letra em px, como na barra da tela. */
  letra?: number
  negrito?: boolean
  etiquetas?: Etiqueta[]
  /** Obrigatorios sem `organizar` (o conferir cobra). */
  x?: number
  y?: number
  largura?: number
  altura?: number
}

export interface ConectorPedido {
  de: string
  para: string
  rotulo?: string
  setas?: Conector['setas']
  traco?: Conector['traco']
  estilo?: Conector['estilo']
}

export interface PedidoCriar {
  titulo?: string
  frame?: string
  perto?: string
  template?: string
  /** O app calcula os lugares pelas setas; x e y sao ignorados. */
  organizar?: Direcao
  blocos: BlocoPedido[]
  conectores: ConectorPedido[]
}

export interface ContextoCriar {
  /** Caixas de todos os quadros abertos (o lugar livre nao cobre nenhum). */
  quadros: readonly Caixa[]
  /** O quadro do agente: ancora quando nao ha `perto`. */
  quadro: Caixa
  novoId(): string
  lote: string
}

export type Criacao =
  | { ok: true; ops: Op[]; lote: string; frameId: string; refs: Map<string, string>; blocos: Bloco[]; avisos: string[] }
  | { ok: false; erro: string }

/** O que todas as partes do plano precisam saber. */
interface Plano {
  doc: DocumentoBlocos
  quadroId: string
  ctx: ContextoCriar
  origem: OrigemBloco
  alcance: ReadonlySet<string>
  zs: { menor: number; maior: number }
  ocupados: Caixa[]
  ancora: Caixa
}

const texto = (t: string | undefined, teto: number): string => semControles(t ?? '').slice(0, teto)
const L = LIMITES_BLOCOS.letras

function zsDe(doc: DocumentoBlocos): { menor: number; maior: number } {
  if (doc.blocos.length === 0) return { menor: 0, maior: 0 }
  return { menor: Math.min(...doc.blocos.map((b) => b.z)), maior: Math.max(...doc.blocos.map((b) => b.z)) }
}

/** Arredonda e prende no teto das coordenadas da lousa (o arquivo descarta o que passa dele ao recarregar). */
const noTeto = (v: number): number => Math.round(Math.min(LIMITES_BLOCOS.coordenada, v))

/** A caixa absoluta: `zero` e o ponto 0,0 do interior do frame; posicao negativa vira 0. */
function caixaDo(p: BlocoPedido, zero: { x: number; y: number }): Caixa {
  const padrao = TAMANHO_NOVO[p.tipo]
  return {
    x: noTeto(zero.x + Math.max(0, p.x ?? 0)),
    y: noTeto(zero.y + Math.max(0, p.y ?? 0)),
    largura: noTeto(Math.max(LIMITES_BLOCOS.ladoMinimo, p.largura ?? padrao.largura)),
    altura: noTeto(Math.max(LIMITES_BLOCOS.ladoMinimo, p.altura ?? padrao.altura)),
  }
}

type Base = Pick<Bloco, 'id' | 'caixa' | 'z' | 'rev' | 'origem'>
const fonteDe = (p: BlocoPedido): { fonte?: Fonte } => (p.fonte ? { fonte: p.fonte } : {})
const alinharDe = (p: BlocoPedido): { alinhar?: Alinhamento } => (p.alinhar ? { alinhar: { h: p.alinhar.h, v: p.alinhar.v } } : {})

/** Cada tipo com os padroes dele (os mesmos de quem cria pela tela). */
const FAZER: { [T in TipoBloco]: (base: Base, p: BlocoPedido) => Bloco } = {
  sticky: (base, p) => ({ ...base, tipo: 'sticky', texto: texto(p.texto, L.sticky), cor: p.cor ?? 'amarelo', ...fonteDe(p), ...alinharDe(p) }),
  forma: (base, p) => ({
    ...base, tipo: 'forma', forma: p.forma ?? 'retangulo', texto: texto(p.texto, L.forma), cor: p.cor ?? 'azul', borda: p.borda ?? p.cor ?? 'azul', ...fonteDe(p), ...alinharDe(p),
  }),
  texto: (base, p) => ({ ...base, tipo: 'texto', texto: texto(p.texto, L.texto), tamanho: p.tamanho ?? 'm', ...fonteDe(p), ...alinharDe(p) }),
  frame: (base, p) => ({ ...base, tipo: 'frame', titulo: texto(p.titulo ?? p.texto, L.frame), cor: p.cor ?? 'cinza', ...alinharDe(p) }),
}

/** Letra, negrito, etiquetas e a letra que encolhe ate caber: o agente nao mede texto, entao nada dele sai cortado. */
function comLetra(b: Bloco, p: BlocoPedido): Bloco {
  const letra = p.letra === undefined ? null : camposDaLetra(b, p.letra)
  if (b.tipo === 'frame') return letra ? { ...b, escala: letra.escala } : b
  return {
    ...b,
    ...(letra ?? {}),
    ...(p.negrito === undefined ? {} : { negrito: p.negrito }),
    ...(p.etiquetas && p.etiquetas.length > 0 ? { etiquetas: [...new Set(p.etiquetas)] } : {}),
    ...(b.tipo === 'texto' ? {} : { caber: true }),
  } as Bloco
}

/** Tamanho do frame que cabe todos os blocos do pedido (posicoes relativas), com a margem. */
function tamanhoDoFrame(blocos: readonly BlocoPedido[]): { largura: number; altura: number } {
  let largura = 0
  let altura = 0
  for (const p of blocos) {
    const t = TAMANHO_NOVO[p.tipo]
    largura = Math.max(largura, Math.max(0, p.x ?? 0) + (p.largura ?? t.largura))
    altura = Math.max(altura, Math.max(0, p.y ?? 0) + (p.altura ?? t.altura))
  }
  return {
    largura: Math.round(Math.max(FRAME_MINIMO.largura, largura + 2 * MARGEM_FRAME)),
    altura: Math.round(Math.max(FRAME_MINIMO.altura, altura + 2 * MARGEM_FRAME)),
  }
}

/** Pares de blocos novos (fora frames) que se cobrem, pelo nome que o agente deu. */
function sobreposicoes(blocos: Bloco[], nomes: Map<string, string>): string[] {
  const soltos = blocos.filter((b) => b.tipo !== 'frame')
  const avisos: string[] = []
  soltos.forEach((a, i) => {
    for (const b of soltos.slice(i + 1)) {
      if (cruzam(a.caixa, b.caixa)) avisos.push(`"${nomes.get(a.id) ?? a.id}" e "${nomes.get(b.id) ?? b.id}" se sobrepõem.`)
    }
  })
  return avisos
}

type Extra = Partial<Conector> & { origem: OrigemBloco }
const ligacao = (id: string, de: Ponta, para: Ponta, extra: Extra): Conector => ({ ...conectorPadrao(id, de, para), ...extra })

const aoQuadro = (pl: Plano, frameId: string): Conector =>
  ligacao(pl.ctx.novoId(), { tipo: 'quadro', id: pl.quadroId }, { tipo: 'bloco', id: frameId }, { origem: pl.origem, rotulo: 'criou' })

const criarOps = (blocos: Bloco[]): Op[] => blocos.map((bloco): Op => ({ op: 'criar', bloco }))
const ligarOps = (conectores: Conector[]): Op[] => conectores.map((conector): Op => ({ op: 'ligar', conector }))

/** Template: instancia em lugar livre, tudo como do agente, e liga o frame de fora ao quadro. */
function doTemplate(pl: Plano, t: Template): Criacao {
  const canto = lugarLivre(pl.ocupados, tamanhoDo(t), pl.ancora)
  const feito = instanciar(t, canto, pl.zs, () => pl.ctx.novoId())
  const blocos = feito.blocos.map((b): Bloco => ({ ...b, origem: pl.origem }))
  // o frame de fora e o maior (o instanciar poe os frames do maior para o menor)
  const fora = blocos.find((b) => b.tipo === 'frame') ?? blocos[0]
  if (!fora) return { ok: false, erro: `O template ${t.id} está vazio.` }
  const conectores = [...feito.conectores.map((c) => ({ ...c, origem: pl.origem })), aoQuadro(pl, fora.id)]
  const ops = [...criarOps(blocos), ...ligarOps(conectores)]
  return { ok: true, ops, lote: pl.ctx.lote, frameId: fora.id, refs: new Map(), blocos, avisos: [] }
}

/** O frame do agente que ele pediu, ou um novo do tamanho do desenho, em lugar livre e abaixo de tudo. */
function frameDoPedido(pl: Plano, pedido: PedidoCriar): { frame: Bloco; novo: boolean } {
  const existente = pedido.frame === undefined ? undefined : pl.doc.blocos.find((b) => b.id === pedido.frame)
  if (existente) return { frame: existente, novo: false }
  const tamanho = tamanhoDoFrame(pedido.blocos)
  const canto = lugarLivre(pl.ocupados, tamanho, pl.ancora)
  const titulo = texto(pedido.titulo, L.frame).trim() || TITULO_PADRAO
  const caixa = { ...canto, ...tamanho }
  return { frame: { id: pl.ctx.novoId(), caixa, z: pl.zs.menor - 1, rev: 0, origem: pl.origem, tipo: 'frame', titulo, cor: 'cinza' }, novo: true }
}

/** O frame existente cresce para caber o que entrou; avisa se passa a encostar em algo fora do alcance. */
function crescer(pl: Plano, frame: Bloco, dentro: Caixa[]): { op?: Op; aviso?: string } {
  const f = frame.caixa
  const direita = Math.max(f.x + f.largura, ...dentro.map((c) => c.x + c.largura + MARGEM_FRAME))
  const baixo = Math.max(f.y + f.altura, ...dentro.map((c) => c.y + c.altura + MARGEM_FRAME))
  const caixa = { ...f, largura: noTeto(direita - f.x), altura: noTeto(baixo - f.y) }
  if (caixa.largura === f.largura && caixa.altura === f.altura) return {}
  const outros = [...pl.doc.blocos.filter((b) => b.id !== frame.id && !pl.alcance.has(b.id)).map((b) => b.caixa), ...pl.ctx.quadros]
  const encosta = outros.some((c) => cruzam(caixa, c) && !cruzam(f, c))
  const op: Op = { op: 'mover', caixas: [{ id: frame.id, caixa }] }
  return encosta ? { op, aviso: `O frame ${frame.id} cresceu e agora encosta em outro bloco ou quadro.` } : { op }
}

function extraDo(c: ConectorPedido, origem: OrigemBloco): Extra {
  return {
    origem,
    ...(c.rotulo ? { rotulo: texto(c.rotulo, L.rotulo) } : {}),
    ...(c.setas ? { setas: c.setas } : {}),
    ...(c.traco ? { traco: c.traco } : {}),
    ...(c.estilo ? { estilo: c.estilo } : {}),
  }
}

interface Desenho {
  blocos: Bloco[]
  refs: Map<string, string>
  nomes: Map<string, string>
}

/** Os blocos do pedido no interior do frame. Frames de dentro acima de tudo; o resto acima deles. */
function blocosDoPedido(pl: Plano, frame: Bloco, pedido: PedidoCriar): Desenho {
  const zero = { x: frame.caixa.x + MARGEM_FRAME, y: frame.caixa.y + MARGEM_FRAME }
  const refs = new Map<string, string>()
  const nomes = new Map<string, string>()
  // como o desenho nasce em lugar livre, ficar acima de tudo nao cobre bloco de ninguem
  const ordem = [...pedido.blocos.filter((p) => p.tipo === 'frame'), ...pedido.blocos.filter((p) => p.tipo !== 'frame')]
  const blocos = ordem.map((p, i) => {
    const b = comLetra(FAZER[p.tipo]({ id: pl.ctx.novoId(), caixa: caixaDo(p, zero), z: pl.zs.maior + 1 + i, rev: 0, origem: pl.origem }, p), p)
    refs.set(p.ref, b.id)
    nomes.set(b.id, p.ref)
    return b
  })
  return { blocos, refs, nomes }
}

function planoDe(doc: DocumentoBlocos, quadroId: string, ctx: ContextoCriar, pedido: PedidoCriar): Plano {
  const perto = pedido.perto === undefined ? undefined : doc.blocos.find((b) => b.id === pedido.perto)
  return {
    doc,
    quadroId,
    ctx,
    alcance: alcanceDoQuadro(doc, quadroId),
    origem: { de: 'agente', quadroId, lote: ctx.lote },
    zs: zsDe(doc),
    ocupados: [...doc.blocos.map((b) => b.caixa), ...ctx.quadros],
    ancora: perto?.caixa ?? ctx.quadro,
  }
}

const tamanhoPedido = (p: BlocoPedido): { largura: number; altura: number } => {
  const { largura, altura } = caixaDo(p, { x: 0, y: 0 })
  return { largura, altura }
}

/** Com "organizar", os lugares saem das setas; sem ele, o pedido fica como veio. */
function comOrganizar(doc: DocumentoBlocos, p: PedidoCriar): PedidoCriar {
  if (!p.organizar) return p
  return { ...p, blocos: comLugares(p.blocos, p.conectores, p.organizar, tamanhoPedido, abaixoDoQueHa(doc, p.frame, MARGEM_FRAME)) }
}

const NEGATIVAS = 'Posições negativas viraram 0 (o 0,0 é o canto de dentro do frame).'

/** Pedido -> ops de um lote. Nao toca o documento: quem aplica e o servico (que ainda confere os limites dele). */
export function planejarCriacao(doc: DocumentoBlocos, quadroId: string, ctx: ContextoCriar, cru: PedidoCriar): Criacao {
  const pedido = comOrganizar(doc, cru)
  const pl = planoDe(doc, quadroId, ctx, pedido)
  const erro = conferir(doc, quadroId, pl.alcance, cru)
  if (erro) return { ok: false, erro }
  const t = pedido.template === undefined ? undefined : templatePorId(pedido.template)
  if (t) return doTemplate(pl, t)

  const { frame, novo } = frameDoPedido(pl, pedido)
  const { blocos, refs, nomes } = blocosDoPedido(pl, frame, pedido)
  const novos = novo ? [frame, ...blocos] : blocos
  const cresceu = novo ? {} : crescer(pl, frame, blocos.map((b) => b.caixa))
  const negativas = pedido.blocos.some((p) => (p.x ?? 0) < 0 || (p.y ?? 0) < 0)
  const avisos = [...(cresceu.aviso ? [cresceu.aviso] : []), ...(negativas ? [NEGATIVAS] : []), ...sobreposicoes(novos, nomes)]
  const id = (ponta: string): string => refs.get(ponta) ?? ponta
  const conectores = pedido.conectores.map((c) =>
    ligacao(ctx.novoId(), { tipo: 'bloco', id: id(c.de) }, { tipo: 'bloco', id: id(c.para) }, extraDo(c, pl.origem)),
  )
  if (novo) conectores.push(aoQuadro(pl, frame.id))
  const comum = { ok: true as const, lote: ctx.lote, frameId: frame.id, refs, avisos }
  if (pedido.organizar) {
    const cresceuOps = cresceu.op ? [cresceu.op] : []
    const a = ajeitarCriacao(aplicarOps(doc, cresceuOps).doc, novos, conectores, pedido.organizar, ctx.quadros)
    return { ...comum, blocos: a.blocos, ops: [...criarOps(a.blocos), ...cresceuOps, ...a.mover, ...ligarOps(a.conectores)] }
  }
  return { ...comum, blocos: novos, ops: [...criarOps(novos), ...(cresceu.op ? [cresceu.op] : []), ...ligarOps(conectores)] }
}
