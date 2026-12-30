// Trocar o tipo de um bloco sem perder nada e copiar so o visual de um para outro (Fatia 53). Puro.
import { LIMITES_BLOCOS, type Alinhamento, type Bloco, type Cor, type Espessura, type Fonte, type TipoForma, type Traco } from '../../../../shared/blocos'
import { contornoDoBloco } from '../../../../shared/blocos/contorno'
import { camposDaLetra, letraDoBloco, negritoDoBloco } from '../../../../shared/blocos/letra'
import type { CamposConteudo, Op } from '../../../../shared/blocos/ops'

export type TipoTrocavel = 'sticky' | 'forma' | 'texto'
/** O menor tamanho em que o tipo novo fica bom: uma caixa de texto e baixinha demais para virar sticky. */
const MINIMO: Record<TipoTrocavel, { largura: number; altura: number }> = {
  sticky: { largura: 140, altura: 110 }, forma: { largura: 140, altura: 80 }, texto: { largura: 60, altura: 30 },
}

/** O mesmo bloco com outro tipo. O tamanho da letra em px, o negrito, o texto e as etiquetas ficam. */
export function viradoPara(b: Bloco, tipo: TipoTrocavel, forma: TipoForma = 'arredondado'): Bloco | null {
  if (b.tipo === 'frame' || b.texto.length > LIMITES_BLOCOS.letras[tipo]) return null
  const { id, caixa, z, rev, origem, texto, grupo, travado, recolhido, soFrente, soltos, etiquetas, fonte, alinhar } = b
  const extras = Object.fromEntries(Object.entries({ grupo, travado, recolhido, soFrente, soltos, etiquetas, fonte, alinhar }).filter(([, v]) => v !== undefined))
  const base = { id, caixa, z, rev, origem, texto, ...extras }
  const cor: Cor = b.tipo === 'texto' ? (tipo === 'sticky' ? 'amarelo' : 'azul') : b.cor
  const caber = b.tipo === 'texto' || b.caber ? { caber: true } : {}
  const novo: Bloco =
    tipo === 'sticky' ? { ...base, tipo, cor, ...caber }
    : tipo === 'forma' ? { ...base, tipo, forma, cor, borda: b.tipo === 'forma' ? b.borda : cor, ...caber }
    : { ...base, tipo, tamanho: 'm' }
  return { ...novo, ...camposDaLetra(novo, letraDoBloco(b)), negrito: negritoDoBloco(b) } as Bloco
}

/** Trocar uma forma por outra e so um campo; mudar de tipo troca o bloco (e o aumenta, se ficou pequeno demais). */
export function opsVirar(blocos: readonly Bloco[], tipo: TipoTrocavel, forma?: TipoForma): { ops: Op[]; longos: number } {
  const ops: Op[] = []
  let longos = 0
  for (const b of blocos) {
    if (b.tipo === 'frame' || b.travado) continue
    if (b.tipo === tipo) {
      if (tipo === 'forma' && forma) ops.push({ op: 'atualizar', id: b.id, revBase: b.rev, campos: { forma } })
      continue
    }
    const novo = viradoPara(b, tipo, forma)
    if (!novo) {
      longos++
      continue
    }
    ops.push({ op: 'virar', id: b.id, revBase: b.rev, bloco: novo })
    const { largura, altura } = b.caixa
    const min = MINIMO[tipo]
    if (largura < min.largura || altura < min.altura) {
      ops.push({ op: 'mover', caixas: [{ id: b.id, caixa: { ...b.caixa, largura: Math.max(largura, min.largura), altura: Math.max(altura, min.altura) } }] })
    }
  }
  return { ops, longos }
}

export interface Visual {
  letra: number
  negrito: boolean
  cor?: Cor
  borda?: Cor
  vazada?: boolean
  caber?: boolean
  fonte?: Fonte
  alinhar?: Alinhamento
  bordaTraco?: Traco
  bordaEspessura?: Espessura
}

export function visualDe(b: Bloco): Visual {
  const v: Visual = { letra: letraDoBloco(b), negrito: negritoDoBloco(b) }
  if (b.tipo !== 'texto') v.cor = b.cor
  if (b.tipo === 'forma') Object.assign(v, { borda: b.borda, vazada: b.vazada ?? false })
  if (b.tipo === 'sticky' || b.tipo === 'forma') v.caber = b.caber ?? false
  if (b.tipo !== 'frame' && b.fonte) v.fonte = b.fonte
  if (b.alinhar) v.alinhar = b.alinhar
  const linha = contornoDoBloco(b)
  if (linha) Object.assign(v, { bordaTraco: linha.traco, bordaEspessura: linha.espessura })
  return v
}

/** O visual aplicado em outro bloco. O que o tipo dele nao tem, o main ignora. */
export function camposDoVisual(b: Bloco, v: Visual): CamposConteudo {
  const { letra, ...resto } = v
  return { ...resto, ...camposDaLetra(b, letra), negrito: v.negrito }
}
