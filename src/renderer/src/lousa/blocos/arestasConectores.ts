// Conectores do documento viram arestas do React Flow (T39.3). Puro: so dados, sem React.
import { MarkerType, type Edge, type EdgeMarker } from '@xyflow/react'
import type { Conector, Cor, DocumentoBlocos, TipoForma } from '../../../../shared/blocos'
import type { NoLousa } from '../nos'
import type { AcoesSeta } from './useConectores'
import { noDaPonta } from './setaLivre'

export interface Tamanho {
  largura: number
  altura: number
  /** So as formas: a seta encosta na borda dela, nao na da caixa. */
  forma?: TipoForma
}

export interface DadosConector extends Record<string, unknown> {
  conector: Conector
  de: Tamanho
  para: Tamanho
  /** Uma ponta e quadro: desenho de "contexto". */
  contexto: boolean
  /** O que as alcas da seta mandam ao main (Fatia 49). */
  acoes?: AcoesSeta
}

const SOLTA: Tamanho = { largura: 0, altura: 0 }

export type ArestaConector = Edge<DadosConector, 'conector'>

/**
 * Hex de cada cor: o contorno medido do tema claro (`--bloco-contorno-*` em temas/claro.ts, >= 3:1 no chao; F18a). O id do marcador do React Flow junta as chaves do objeto:
 * com `var(...)` ele sairia com parenteses no id, e o SVG nao acharia a seta.
 */
export const COR_HEX: Record<Cor, string> = {
  amarelo: '#958423',
  laranja: '#B8742B',
  vermelho: '#D76056',
  rosa: '#D54DBE',
  roxo: '#8D73DE',
  azul: '#5484D7',
  verde: '#249942',
  cinza: '#7A7B80',
  branco: '#8A8B90',
  giz: '#948760',
}

/** Cor do --trab (tokens.css): a linha de contexto, que liga um bloco a um terminal. */
export const COR_CONTEXTO = '#9cc4f0'

/** Acima dos blocos (z de -2000 a -1001) e abaixo dos quadros (z 0). */
const Z_CONECTOR = -1

export function corDoConector(c: Conector, contexto: boolean): string {
  return contexto ? COR_CONTEXTO : COR_HEX[c.cor]
}

function marcadores(c: Conector, cor: string): Pick<ArestaConector, 'markerStart' | 'markerEnd'> {
  // o marcador cresce com a espessura da linha (strokeWidth): na grossa, ele encolhe para nao virar um triangulo enorme
  const lado = c.espessura === 'grossa' ? 13 : c.espessura === 'fina' ? 24 : 18
  const seta: EdgeMarker = { type: MarkerType.ArrowClosed, color: cor, width: lado, height: lado }
  return {
    markerEnd: c.setas === 'fim' || c.setas === 'ambas' ? seta : undefined,
    markerStart: c.setas === 'inicio' || c.setas === 'ambas' ? seta : undefined,
  }
}

const mesmoTamanho = (a: Tamanho, b: Tamanho): boolean => a.largura === b.largura && a.altura === b.altura && a.forma === b.forma

/** Uma aresta por conector cujas duas pontas estao em `tamanhos`; reusa a anterior quando nada mudou. */
export function montarArestasConectores(
  doc: DocumentoBlocos,
  tamanhos: ReadonlyMap<string, Tamanho>,
  anteriores?: ReadonlyMap<string, ArestaConector>,
  acoes?: AcoesSeta,
): ArestaConector[] {
  const arestas: ArestaConector[] = []
  for (const c of doc.conectores) {
    const de = c.de.tipo === 'livre' ? SOLTA : tamanhos.get(c.de.id)
    const para = c.para.tipo === 'livre' ? SOLTA : tamanhos.get(c.para.id)
    // quadro ainda nao montado (ou bloco que saiu): sem aresta, e a tela nao quebra
    if (!de || !para) continue
    const antiga = anteriores?.get(c.id)
    if (antiga?.data && antiga.data.conector === c && mesmoTamanho(antiga.data.de, de) && mesmoTamanho(antiga.data.para, para)) {
      arestas.push(antiga)
      continue
    }
    const contexto = c.de.tipo === 'quadro' || c.para.tipo === 'quadro'
    arestas.push({
      id: c.id,
      type: 'conector',
      source: noDaPonta(c, 'de'),
      target: noDaPonta(c, 'para'),
      sourceHandle: 'centro',
      targetHandle: 'centro',
      zIndex: Z_CONECTOR,
      // a prova acha a linha de contexto pela classe (T39.7)
      className: contexto ? 'conector conector-contexto' : 'conector',
      ...marcadores(c, corDoConector(c, contexto)),
      data: { conector: c, de: { ...de }, para: { ...para }, contexto, ...(acoes ? { acoes } : {}) },
    })
  }
  return arestas
}

const numero = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined)

/** Tamanho de cada no (blocos e quadros) a partir dos nos do React Flow (measured > width/height > style). */
export function tamanhosDosNos(nos: NoLousa[]): Map<string, Tamanho> {
  const mapa = new Map<string, Tamanho>()
  for (const no of nos) {
    const largura = no.measured?.width ?? no.width ?? numero(no.style?.width)
    const altura = no.measured?.height ?? no.height ?? numero(no.style?.height)
    if (largura !== undefined && altura !== undefined) mapa.set(no.id, { largura, altura, ...(no.type === 'bloco' && no.data.bloco.tipo === 'forma' ? { forma: no.data.bloco.forma } : {}) })
  }
  return mapa
}

/** Chave de texto dos tamanhos: muda so quando um tamanho (ou a lista de nos) muda, nunca com a posicao. */
export function chaveDosTamanhos(tamanhos: ReadonlyMap<string, Tamanho>): string {
  return JSON.stringify([...tamanhos].map(([id, t]) => t.forma ? [id, t.largura, t.altura, t.forma] : [id, t.largura, t.altura]))
}

/** O caminho de volta da chave: os tamanhos dependem so do texto, e o memo do React confere so ele. */
export function tamanhosDaChave(chave: string): Map<string, Tamanho> {
  const lista = JSON.parse(chave) as Array<[string, number, number, TipoForma?]>
  return new Map(lista.map(([id, largura, altura, forma]) => [id, { largura, altura, ...(forma ? { forma } : {}) }]))
}
