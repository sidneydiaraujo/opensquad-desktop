// As ferramentas da lousa para um quadro (F6, T42.4): leem o documento, planejam com as funcoes puras e aplicam
// pelo servico de blocos (o mesmo da tela: grava, avisa a tela e respeita o modo so de leitura).
import { novoIdBloco, type Caixa, type DocumentoBlocos } from '../../../shared/blocos'
import { aplicarOps, type Op } from '../../../shared/blocos/ops'
import type { RespostaAplicar } from '../../../shared/ipcBlocos'
import type { RespostaFerramenta } from '../ferramentas'
import { alcanceDoQuadro, lerBlocos } from './alcance'
import { planejarAtualizacao, respostaDaAtualizacao, type ItemAtualizar } from './atualizar'
import { planejarCriacao, type Criacao, type PedidoCriar } from './criar'

/** O que as ferramentas precisam da lousa; o main liga depois que o arquivo dos blocos terminou de ler. */
export interface AcessoBlocos {
  doc(): DocumentoBlocos
  aplicar(ops: Op[]): RespostaAplicar
  /** Caixas de todos os quadros da lousa. */
  quadros(): Caixa[]
  caixaDo(quadroId: string): Caixa | undefined
}

export interface FerramentasBlocos {
  ler(pagina: number): Promise<RespostaFerramenta>
  criarBlocos(pedido: PedidoCriar): Promise<RespostaFerramenta>
  atualizarBlocos(itens: ItemAtualizar[]): Promise<RespostaFerramenta>
}

export const AINDA_ABRINDO = '[Mãozinha] A lousa ainda está abrindo; tente de novo em alguns segundos.'

export const AMPLIA_ALCANCE =
  'O frame ficaria por cima de blocos que você não vê; nada mudou. Desenhe em outro lugar ou crie um frame novo (criar_blocos sem "frame").'

/**
 * Mexer na caixa de um frame proprio nao pode trazer para o alcance o que o usuario nao ligou ao quadro (D81): confere
 * o alcance depois das ops e recusa se entrou algum bloco que nao estava nele e nao nasceu nelas.
 */
export function ampliaAlcance(doc: DocumentoBlocos, quadroId: string, ops: Op[]): boolean {
  const antes = alcanceDoQuadro(doc, quadroId)
  const criados = new Set(ops.flatMap((o) => (o.op === 'criar' ? [o.bloco.id] : [])))
  const depois = alcanceDoQuadro(aplicarOps(doc, ops).doc, quadroId)
  return [...depois].some((id) => !antes.has(id) && !criados.has(id))
}

const novoLote = (): string => `l${novoIdBloco().slice(1)}`

function recusasDoAplicar(r: RespostaAplicar, total: number): string[] {
  if (r.aviso) return [r.aviso]
  if (r.recusadas.length === 0) return []
  const motivos = [...new Set(r.recusadas.map((x) => x.motivo))].join(', ')
  return [`A lousa recusou ${r.recusadas.length} de ${total} passos (${motivos}); confira com ler_blocos.`]
}

function respostaDaCriacao(c: Extract<Criacao, { ok: true }>, r: RespostaAplicar, pedido: PedidoCriar): RespostaFerramenta {
  const recusas = recusasDoAplicar(r, c.ops.length)
  if (r.aviso) return { texto: `[Mãozinha] Nada foi criado. ${r.aviso}`, erro: true }
  const frame = c.blocos.find((b) => b.id === c.frameId)
  // lote pela metade: conta so os blocos que nasceram
  const caidos = r.recusadas.filter((x) => c.ops[x.indice]?.op === 'criar').length
  const feitos = c.blocos.length - caidos
  const ids = [...c.refs].map(([ref, id]) => `- ${ref} → ${id}`)
  const comoFrame = frame
    ? ` O frame ${frame.id} está em x=${frame.caixa.x} y=${frame.caixa.y} ${frame.caixa.largura}×${frame.caixa.altura} (absoluto).`
    : ` No frame ${c.frameId}.`
  const linhas = [
    `[Mãozinha] Criei ${feitos} ${feitos === 1 ? 'bloco' : 'blocos'} (rev 0).${comoFrame}`,
    ...(pedido.template === undefined ? ['', 'Ids de cada ref:', ...ids] : []),
    ...(c.avisos.length > 0 || recusas.length > 0 ? ['', 'Avisos:', ...c.avisos.map((a) => `- ${a}`), ...recusas.map((a) => `- ${a}`)] : []),
    '',
    'Para mudar algo, use atualizar_blocos com o id e a rev 0; para desenhar mais neste frame, criar_blocos com "frame".',
  ]
  return { texto: linhas.join('\n') }
}

/** As ferramentas para o quadro `quadroId`, com a lousa ja aberta. */
export function ferramentasDeBlocos(acesso: AcessoBlocos, quadroId: string, novoId: () => string = novoIdBloco): FerramentasBlocos {
  return {
    ler: (pagina) => Promise.resolve({ texto: lerBlocos(acesso.doc(), quadroId, pagina) }),
    criarBlocos: (pedido) => {
      const quadro = acesso.caixaDo(quadroId)
      if (!quadro) return Promise.resolve({ texto: '[Mãozinha] Seu quadro não está na lousa.', erro: true })
      const ctx = { quadros: acesso.quadros(), quadro, novoId, lote: novoLote() }
      const c = planejarCriacao(acesso.doc(), quadroId, ctx, pedido)
      if (!c.ok) return Promise.resolve({ texto: `[Mãozinha] ${c.erro}`, erro: true })
      if (ampliaAlcance(acesso.doc(), quadroId, c.ops)) return Promise.resolve({ texto: `[Mãozinha] ${AMPLIA_ALCANCE}`, erro: true })
      return Promise.resolve(respostaDaCriacao(c, acesso.aplicar(c.ops), pedido))
    },
    atualizarBlocos: (itens) => {
      const p = planejarAtualizacao(acesso.doc(), quadroId, itens)
      if (!p.ok) return Promise.resolve({ texto: `[Mãozinha] ${p.erro}`, erro: true })
      if (ampliaAlcance(acesso.doc(), quadroId, p.ops)) return Promise.resolve({ texto: `[Mãozinha] ${AMPLIA_ALCANCE}`, erro: true })
      const r = p.ops.length > 0 ? acesso.aplicar(p.ops) : { inversas: [], recusadas: [] }
      return Promise.resolve({ texto: respostaDaAtualizacao(itens, p, r, acesso.doc()) })
    },
  }
}

/** A porta que o main liga depois; antes disso, cada ferramenta responde que a lousa ainda esta abrindo. */
export interface PortaBlocos {
  readonly ligada: boolean
  usar(): AcessoBlocos
}

export function ferramentasPelaPorta(porta: PortaBlocos, quadroId: string): FerramentasBlocos {
  const abrindo = (): Promise<RespostaFerramenta> => Promise.resolve({ texto: AINDA_ABRINDO, erro: true })
  const agora = (): FerramentasBlocos => ferramentasDeBlocos(porta.usar(), quadroId)
  return {
    ler: (pagina) => (porta.ligada ? agora().ler(pagina) : abrindo()),
    criarBlocos: (pedido) => (porta.ligada ? agora().criarBlocos(pedido) : abrindo()),
    atualizarBlocos: (itens) => (porta.ligada ? agora().atualizarBlocos(itens) : abrindo()),
  }
}
