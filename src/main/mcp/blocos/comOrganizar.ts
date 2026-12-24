// `criar_blocos` com "organizar" (Fatia 53): o agente diz os blocos e as setas, e o app calcula os lugares. Puro.
import type { Bloco, Caixa, Conector, DocumentoBlocos } from '../../../shared/blocos'
import { arranjar } from '../../../shared/blocos/arranjo'
import { dentroDoFrame } from '../../../shared/blocos/geometria'
import type { Op } from '../../../shared/blocos/ops'
import { ajeitarSetas } from '../../../shared/blocos/opsExtras'
import { organizar, type Direcao } from '../../../shared/blocos/organizar'
import type { BlocoPedido, ConectorPedido } from './criar'

const VAO = 28

/** Lugares de partida (o tamanho do frame novo sai daqui); num frame que ja tem algo, o desenho entra embaixo. */
export function comLugares(blocos: readonly BlocoPedido[], conectores: readonly ConectorPedido[], direcao: Direcao, tamanhoDe: (p: BlocoPedido) => { largura: number; altura: number }, desce: number): BlocoPedido[] {
  const setas = conectores.map((c, i) => (c.setas === 'inicio' ? { id: String(i), de: c.para, para: c.de } : { id: String(i), de: c.de, para: c.para }))
  const { lugar } = organizar(blocos.map((p) => ({ id: p.ref, ...tamanhoDe(p) })), setas, { direcao, vaoCamada: conectores.some((c) => c.rotulo) ? 120 : 80, vao: VAO })
  return blocos.map((p) => {
    const l = lugar.get(p.ref) ?? { x: 0, y: 0 }
    return { ...p, x: l.x, y: l.y + desce }
  })
}

/** Quanto descer dentro de um frame que ja tem blocos, a partir do ponto 0,0 do interior. */
export function abaixoDoQueHa(doc: DocumentoBlocos, frameId: string | undefined, margem: number): number {
  const frame = doc.blocos.find((b) => b.id === frameId)
  if (!frame) return 0
  const dentro = new Set(dentroDoFrame(frame, doc.blocos))
  const fundos = doc.blocos.filter((b) => dentro.has(b.id)).map((b) => b.caixa.y + b.caixa.altura)
  return fundos.length > 0 ? Math.max(...fundos) + margem - (frame.caixa.y + margem) : 0
}

export interface Ajeitado {
  blocos: Bloco[]
  conectores: Conector[]
  /** Blocos que ja existiam e mudaram de caixa (o frame que cresceu). */
  mover: Op[]
}

/** As setas no sentido do fluxo e a ultima conferencia de lugar, com tudo ja na lousa. */
export function ajeitarCriacao(doc: DocumentoBlocos, novos: Bloco[], conectores: Conector[], direcao: Direcao, quadros: readonly Caixa[]): Ajeitado {
  const junto: DocumentoBlocos = { ...doc, blocos: [...doc.blocos, ...novos], conectores: [...doc.conectores, ...conectores] }
  const a = arranjar(junto, { ids: novos.filter((b) => b.tipo !== 'frame').map((b) => b.id), direcao, quadros })
  if (!a) return { blocos: novos, conectores, mover: [] }
  const caixa = new Map(a.caixas.map((c) => [c.id, c.caixa]))
  const nasceu = new Set(novos.map((b) => b.id))
  const velhas = a.caixas.filter((c) => !nasceu.has(c.id))
  return {
    blocos: novos.map((b): Bloco => ({ ...b, caixa: caixa.get(b.id) ?? b.caixa })),
    conectores: ajeitarSetas(conectores, a.setas).conectores,
    mover: velhas.length > 0 ? [{ op: 'mover', caixas: velhas }] : [],
  }
}
