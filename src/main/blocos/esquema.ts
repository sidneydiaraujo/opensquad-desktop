// Formato dos blocos no disco e no canal (T37.2). A leitura do arquivo e tolerante item a item (como a do
// estado, R1.2): um bloco fora do formato sai e o resto fica. Texto passa por `semControles` (D73) antes de
// ser guardado, porque pode vir de um agente e um dia vira tecla num terminal.
import { z } from 'zod'
import { DESENHOS_PONTA, ETIQUETAS, FORMAS, LIMITES_BLOCOS, documentoVazio, type DesenhoPonta, type Etiqueta, type TipoForma, type Bloco, type Conector, type DocumentoBlocos } from '../../shared/blocos'
import type { Op } from '../../shared/blocos/ops'
import { semControles } from '../../shared/digitar'

const { coordenada, ladoMinimo, letras, escala } = LIMITES_BLOCOS

const texto = (max: number) => z.string().transform(semControles).pipe(z.string().max(max))
const coord = z.number().finite().min(-coordenada).max(coordenada)
const lado = z.number().finite().min(ladoMinimo).max(coordenada)
const Escala = z.number().finite().min(escala.min).max(escala.max)

export const SchemaCaixa = z.object({ x: coord, y: coord, largura: lado, altura: lado })
const Id = z.string().min(1).max(64)
const Cor = z.enum(['amarelo', 'laranja', 'vermelho', 'rosa', 'roxo', 'azul', 'verde', 'cinza', 'branco', 'giz'])
const Forma = z.enum(FORMAS as readonly [TipoForma, ...TipoForma[]])
const Tamanho = z.enum(['p', 'm', 'g', 'titulo'])
const Fonte = z.enum(['arial', 'leitura', 'serifa', 'titulo', 'mono', 'manuscrita', 'condensada', 'arredondada'])
const Lado = z.enum(['cima', 'baixo', 'esquerda', 'direita'])
const Alinhar = z.object({ h: z.enum(['esquerda', 'centro', 'direita']), v: z.enum(['cima', 'meio', 'baixo']) }).strict()
const Origem = z.union([
  z.object({ de: z.literal('usuario') }),
  z.object({ de: z.literal('agente'), quadroId: Id, lote: Id }),
  z.object({ de: z.literal('template'), templateId: Id }),
])

// Fatia 53: grupo, trava, ramo guardado, etiquetas e letra que se ajusta
const Sim = z.boolean().optional()
const Grupo = z.string().max(64).optional()
const Etiquetas = z.array(z.enum(ETIQUETAS as readonly [Etiqueta, ...Etiqueta[]])).max(ETIQUETAS.length).optional()
const base = { id: Id, caixa: SchemaCaixa, z: coord, rev: z.number().int().min(0).max(1_000_000_000), origem: Origem, grupo: Grupo, travado: Sim }

const Soltos = z.number().int().min(0).max(LIMITES_BLOCOS.blocos).optional()
const letra = { recolhido: Sim, soFrente: Sim, soltos: Soltos, etiquetas: Etiquetas, fonte: Fonte.optional(), escala: Escala.optional(), negrito: z.boolean().optional(), alinhar: Alinhar.optional() }

// Fatia 55: o contorno da forma e do frame usa os mesmos nomes da linha da seta
const Traco = z.enum(['cheio', 'tracejado', 'pontilhado'])
const Espessura = z.enum(['fina', 'media', 'grossa'])
const contorno = { bordaTraco: Traco.optional(), bordaEspessura: Espessura.optional() }

export const SchemaBloco = z.discriminatedUnion('tipo', [
  z.object({ ...base, tipo: z.literal('sticky'), texto: texto(letras.sticky), cor: Cor, caber: Sim, ...letra }),
  z.object({ ...base, tipo: z.literal('forma'), forma: Forma, texto: texto(letras.forma), cor: Cor, borda: Cor, vazada: Sim, caber: Sim, ...contorno, ...letra }),
  z.object({ ...base, tipo: z.literal('texto'), texto: texto(letras.texto), tamanho: Tamanho, ...letra }),
  z.object({ ...base, tipo: z.literal('frame'), titulo: texto(letras.frame), cor: Cor, escala: Escala.optional(), alinhar: Alinhar.optional(), ...contorno }),
])

const Estilo = z.enum(['reto', 'curvo', 'cotovelo'])
const LetraRotulo = z.enum(['p', 'm', 'g'])
const Setas = z.enum(['fim', 'inicio', 'ambas', 'nenhuma'])
// Fatia 49: ponta presa (com o lugar onde o usuario a prendeu) ou solta na lousa
const Ponta = z.union([
  z.object({ tipo: z.enum(['bloco', 'quadro']), id: Id, lado: Lado.optional(), em: z.number().min(0).max(1).optional() }),
  z.object({ tipo: z.literal('livre'), x: coord, y: coord }),
])
const Dobra = z.object({ ao: z.number().finite().min(-20).max(20), fora: coord })
const DesenhoPonta = z.enum(DESENHOS_PONTA as readonly [DesenhoPonta, ...DesenhoPonta[]])
export const SchemaConector = z.object({
  id: Id,
  de: Ponta,
  para: Ponta,
  rotulo: texto(letras.rotulo).optional(),
  cor: Cor,
  estilo: Estilo,
  traco: Traco,
  setas: Setas,
  dobra: Dobra.optional(),
  espessura: Espessura.optional(),
  letra: LetraRotulo.optional(),
  pontaDe: DesenhoPonta.optional(),
  pontaPara: DesenhoPonta.optional(),
  auto: Sim,
  origem: Origem,
})

const Campos = z.object({
  texto: texto(letras.texto).optional(), // o teto de cada tipo e conferido contra o bloco (`passaDoLimite`)
  cor: Cor.optional(),
  forma: Forma.optional(),
  borda: Cor.optional(),
  tamanho: Tamanho.optional(),
  titulo: texto(letras.frame).optional(),
  fonte: Fonte.optional(),
  escala: Escala.optional(),
  negrito: z.boolean().optional(),
  vazada: z.boolean().optional(),
  alinhar: Alinhar.optional(),
  caber: Sim,
  etiquetas: Etiquetas,
  grupo: Grupo,
  travado: Sim,
  recolhido: Sim,
  soFrente: Sim,
  soltos: Soltos,
  ...contorno,
})

/** T39.1: o que a barra muda numa linha; `rotulo: ''` apaga. Pelo menos um campo, nenhum de fora. */
const CamposConector = z
  .object({ cor: Cor.optional(), estilo: Estilo.optional(), traco: Traco.optional(), setas: Setas.optional(), rotulo: texto(letras.rotulo).optional(), espessura: Espessura.optional(), letra: LetraRotulo.optional(), dobra: Dobra.nullable().optional(), pontaDe: DesenhoPonta.optional(), pontaPara: DesenhoPonta.optional() })
  .strict()
  .refine((c) => Object.values(c).some((v) => v !== undefined), 'Nada para mudar')

const LugarNoBloco = z.object({ lado: Lado, em: z.number().min(0).max(1).optional() }).nullable()
const SetaAjeitada = z.object({ id: Id, de: LugarNoBloco, para: LugarNoBloco, dobra: Dobra.nullable(), auto: z.boolean() })

export const SchemaOp = z.discriminatedUnion('op', [
  z.object({ op: z.literal('criar'), bloco: SchemaBloco }),
  z.object({ op: z.literal('atualizar'), id: Id, revBase: z.number().int().min(0), campos: Campos }),
  z.object({ op: z.literal('mover'), caixas: z.array(z.object({ id: Id, caixa: SchemaCaixa })).min(1).max(LIMITES_BLOCOS.opsPorChamada * 10) }),
  z.object({ op: z.literal('remover'), ids: z.array(Id).min(1).max(LIMITES_BLOCOS.opsPorChamada * 10) }),
  z.object({ op: z.literal('ordem'), zs: z.array(z.object({ id: Id, z: coord })).min(1).max(LIMITES_BLOCOS.opsPorChamada * 10) }),
  z.object({ op: z.literal('ligar'), conector: SchemaConector }),
  z.object({ op: z.literal('desligar'), ids: z.array(Id).min(1).max(LIMITES_BLOCOS.opsPorChamada * 10) }),
  z.object({ op: z.literal('ajustarConector'), id: Id, campos: CamposConector }),
  z.object({ op: z.literal('religar'), id: Id, de: Ponta.optional(), para: Ponta.optional() }),
  z.object({ op: z.literal('virar'), id: Id, revBase: z.number().int().min(0), bloco: SchemaBloco }),
  z.object({ op: z.literal('ajeitarSetas'), setas: z.array(SetaAjeitada).min(1).max(LIMITES_BLOCOS.conectores) }),
])

export const SchemaOps = z.array(SchemaOp).min(1).max(LIMITES_BLOCOS.opsPorChamada)

/** Texto de um `atualizar` maior que o teto do tipo do bloco (o zod so sabe o teto geral). */
export function passaDoLimite(bloco: Bloco | undefined, op: Op): boolean {
  if (op.op !== 'atualizar' || !bloco) return false
  const t = op.campos.texto
  if (t === undefined || bloco.tipo === 'frame') return false
  return t.length > letras[bloco.tipo]
}

export interface LeituraBlocos {
  doc: DocumentoBlocos
  soLeitura: boolean
  descartados: number
}

/** Ate onde esta versao do app sabe ler. */
export const VERSAO_BLOCOS = 1

/** Salto de versao: hoje so existe a 1. Devolve null se nao for um documento que este app entende. */
export function migrarBlocos(bruto: unknown): { versao: 1; blocos: unknown; conectores: unknown; notasMigradas?: true } | null {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return null
  const b = bruto as Record<string, unknown>
  if (b.versao !== 1) return null
  return { versao: 1, blocos: b.blocos, conectores: b.conectores, ...(b.notasMigradas === true ? { notasMigradas: true as const } : {}) }
}

function lerItens<T extends { id: string }>(lista: unknown, schema: z.ZodType<T>, perdidos: { n: number }): T[] {
  if (lista === undefined) return []
  if (!Array.isArray(lista)) {
    perdidos.n++
    return []
  }
  const vistos = new Set<string>()
  const saida: T[] = []
  for (const item of lista) {
    const lido = schema.safeParse(item)
    if (!lido.success || vistos.has(lido.data.id)) perdidos.n++
    else {
      vistos.add(lido.data.id)
      saida.push(lido.data)
    }
  }
  return saida
}

/**
 * Le o documento do disco. Item ruim sai e o resto fica. Versao mais nova que a conhecida: le do jeito que da
 * e marca `soLeitura` (o app nunca grava por cima). Lanca se nem for um documento (o servico guarda o arquivo).
 */
export function lerBlocos(bruto: unknown): LeituraBlocos {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) throw new Error('blocos.json não é um documento')
  const versao = (bruto as Record<string, unknown>).versao
  if (typeof versao !== 'number') throw new Error('blocos.json sem versão')
  const soLeitura = versao > VERSAO_BLOCOS
  const migrado = migrarBlocos(soLeitura ? { ...(bruto as object), versao: 1 } : bruto)
  if (!migrado) throw new Error(`blocos.json com versão ${versao} que não se conhece`)
  const perdidos = { n: 0 }
  const blocos = lerItens(migrado.blocos, SchemaBloco, perdidos) as Bloco[]
  const ids = new Set(blocos.map((b) => b.id))
  const conectores = lerItens(migrado.conectores, SchemaConector, perdidos).filter((c) => {
    const ok = [c.de, c.para].every((p) => p.tipo !== 'bloco' || ids.has(p.id))
    if (!ok) perdidos.n++
    return ok
  }) as Conector[]
  const doc: DocumentoBlocos = { ...documentoVazio(), blocos, conectores, ...(migrado.notasMigradas ? { notasMigradas: true } : {}) }
  return { doc, soLeitura, descartados: perdidos.n }
}
