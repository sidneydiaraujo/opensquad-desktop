// Frames (T39.6): quem esta dentro de um frame, o que anda junto com ele e a ordem de empilhar. Puro.
import type { NodeChange } from '@xyflow/react'
import type { Bloco } from '../../../../shared/blocos'
import type { NoLousa } from '../nos'

type Caixa = Bloco['caixa']

/** Os frames ficam de -4000 a -3001: com a elevacao de +1000 da selecao ainda ficam abaixo dos outros blocos (-2000). */
export const Z_FRAME_BASE = -4000
const Z_FRAME_MAXIMO = 999

const contem = (f: Caixa, c: Caixa): boolean =>
  c.x >= f.x && c.y >= f.y && c.x + c.largura <= f.x + f.largura && c.y + c.altura <= f.y + f.altura

/** Ids dos blocos inteiros dentro do frame (caixa contida, inclusive frames menores e o que esta dentro deles). */
export function dentroDoFrame(frame: Bloco, blocos: Bloco[]): string[] {
  // caixa contida na do frame ja inclui frames menores e o que esta dentro deles (contencao e transitiva)
  return blocos.filter((b) => b.id !== frame.id && contem(frame.caixa, b.caixa)).map((b) => b.id)
}

/**
 * Mudancas de posicao extras: quando um frame anda, os de dentro andam o mesmo delta (os que ja tem mudanca
 * propria, como os selecionados, nao: o React Flow ja os move). `filhos`: frameId -> ids dentro.
 */
export function comFilhosDoFrame(
  mudancas: NodeChange<NoLousa>[],
  nos: NoLousa[],
  filhos: ReadonlyMap<string, string[]>,
): NodeChange<NoLousa>[] {
  const porId = new Map(nos.map((n) => [n.id, n]))
  const comMudanca = new Set(mudancas.map((m) => ('id' in m ? m.id : '')))
  const extras: NodeChange<NoLousa>[] = []
  for (const m of mudancas) {
    if (m.type !== 'position' || !m.position) continue
    const lista = filhos.get(m.id)
    const frame = porId.get(m.id)
    if (!lista || !frame) continue
    const dx = m.position.x - frame.position.x
    const dy = m.position.y - frame.position.y
    for (const id of lista) {
      const filho = porId.get(id)
      if (!filho || comMudanca.has(id)) continue
      comMudanca.add(id)
      extras.push({ type: 'position', id, dragging: m.dragging, position: { x: filho.position.x + dx, y: filho.position.y + dy } })
    }
  }
  return extras.length > 0 ? [...mudancas, ...extras] : mudancas
}

/** zIndex dos frames: sempre atras dos outros blocos; frame maior atras do menor (aninhados). */
export function ordemDosFrames(blocos: Bloco[]): Map<string, number> {
  const area = (b: Bloco): number => b.caixa.largura * b.caixa.altura
  const frames = blocos.map((b, i) => ({ b, i })).filter(({ b }) => b.tipo === 'frame')
  frames.sort((x, y) => area(y.b) - area(x.b) || x.i - y.i)
  return new Map(frames.map(({ b }, rank) => [b.id, Z_FRAME_BASE + Math.min(rank, Z_FRAME_MAXIMO)]))
}
