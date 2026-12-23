// Setas soltas (Fatia 49). O React Flow so desenha aresta entre dois nos: cada ponta solta ganha um no invisivel de
// 1 px ("ancora"), com as medidas ja escritas, que nao se seleciona nem se arrasta. Quem mexe nela sao as alcas da
// propria seta. Tambem: a ponta solta dentro de um frame anda com ele. Puro.
import { Position, type Node } from '@xyflow/react'
import type { Caixa, Conector, DocumentoBlocos, Ponta, PontaLivre } from '../../../../shared/blocos'
import type { Op } from '../../../../shared/blocos/ops'

export type AncoraNo = Node<Record<string, never>, 'ancora'>
const PREFIXO = 'ancora:'
export const ehAncora = (id: string): boolean => id.startsWith(PREFIXO)

/** O no em que a ponta se prende: o bloco, o terminal ou a ancora dela. */
export const noDaPonta = (c: Conector, qual: 'de' | 'para'): string => {
  const p = c[qual]
  return p.tipo === 'livre' ? `${PREFIXO}${c.id}:${qual}` : p.id
}

const alca = (type: 'source' | 'target') => ({ id: 'centro', type, position: Position.Top, x: 0, y: 0, width: 1, height: 1 })
const SEM_DADOS: Record<string, never> = {}

export function ancorasDe(doc: DocumentoBlocos): AncoraNo[] {
  const nos: AncoraNo[] = []
  for (const c of doc.conectores)
    for (const qual of ['de', 'para'] as const) {
      const p = c[qual]
      if (p.tipo !== 'livre') continue
      nos.push({
        id: noDaPonta(c, qual),
        type: 'ancora',
        position: { x: p.x - 0.5, y: p.y - 0.5 },
        width: 1,
        height: 1,
        measured: { width: 1, height: 1 },
        handles: [alca('source'), alca('target')],
        selectable: false,
        draggable: false,
        focusable: false,
        connectable: false,
        deletable: false,
        zIndex: -1,
        data: SEM_DADOS,
      })
    }
  return nos
}

export const andar = (p: Ponta, dx: number, dy: number): Ponta => (p.tipo === 'livre' ? { tipo: 'livre', x: Math.round(p.x + dx), y: Math.round(p.y + dy) } : p)

const dentro = (p: PontaLivre, c: Caixa): boolean => p.x >= c.x && p.x <= c.x + c.largura && p.y >= c.y && p.y <= c.y + c.altura

/** Frames que so mudaram de lugar levam as pontas soltas que estavam dentro deles. */
export function opsDasPontasNoFrame(doc: DocumentoBlocos, movidas: ReadonlyArray<{ id: string; caixa: Caixa }>): Op[] {
  const frames = movidas.flatMap(({ id, caixa }) => {
    const b = doc.blocos.find((x) => x.id === id)
    const mesmoTamanho = b && b.caixa.largura === caixa.largura && b.caixa.altura === caixa.altura
    return b?.tipo === 'frame' && mesmoTamanho ? [{ antes: b.caixa, dx: caixa.x - b.caixa.x, dy: caixa.y - b.caixa.y }] : []
  })
  if (frames.length === 0) return []
  const levar = (p: Ponta): Ponta | undefined => {
    const f = p.tipo === 'livre' ? frames.find((x) => dentro(p, x.antes)) : undefined
    return f && andar(p, f.dx, f.dy)
  }
  return doc.conectores.flatMap((c): Op[] => {
    const [de, para] = [levar(c.de), levar(c.para)]
    return de || para ? [{ op: 'religar', id: c.id, ...(de ? { de } : {}), ...(para ? { para } : {}) }] : []
  })
}
