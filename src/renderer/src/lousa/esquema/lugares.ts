// Contas de lugar que as acoes do esquema dividem (Fatia 53): quem cobre quem, e o frame que cresce para o bloco novo
// nao nascer do lado de fora. Puro.
import type { Bloco, Caixa, DocumentoBlocos } from '../../../../shared/blocos'
import { envolver } from '../../../../shared/blocos/arranjo'
import { contem } from '../../../../shared/blocos/geometria'
import type { Op } from '../../../../shared/blocos/ops'
import { ocultos } from '../../../../shared/blocos/ramos'
import { lugarLivre } from '../../../../shared/lugar'

const MARGEM = 40

export const cobre = (a: Caixa, b: Caixa, folga = 0): boolean =>
  a.x < b.x + b.largura + folga && b.x < a.x + a.largura + folga && a.y < b.y + b.altura + folga && b.y < a.y + a.altura + folga

/** Blocos a vista (frame nao: e moldura) e terminais: onde um bloco novo nao pode cair. */
export function estorvos(doc: DocumentoBlocos, quadros: readonly Caixa[], menos: ReadonlySet<string> = new Set()): Caixa[] {
  const fora = ocultos(doc)
  return [...doc.blocos.filter((b) => b.tipo !== 'frame' && !menos.has(b.id) && !fora.has(b.id)).map((b) => b.caixa), ...quadros]
}

/** O primeiro lugar livre andando num eixo; se nao houver perto, o livre mais proximo em qualquer lado. */
export function deslizar(caixa: Caixa, eixo: 'x' | 'y', ocupados: Caixa[]): Caixa {
  let c = caixa
  for (let i = 0; i < 60; i++) {
    const nela = ocupados.filter((o) => cobre(c, o, 10))
    if (nela.length === 0) return c
    c = eixo === 'x' ? { ...c, x: Math.max(...nela.map((o) => o.x + o.largura)) + 28 } : { ...c, y: Math.max(...nela.map((o) => o.y + o.altura)) + 28 }
  }
  return { ...caixa, ...lugarLivre(ocupados, caixa, caixa) }
}

/**
 * Os frames de `vizinho` que precisam crescer para as caixas caberem neles; null quando crescer cobriria algo de fora
 * (quem chamou decide outro lugar).
 */
export function crescerPara(doc: DocumentoBlocos, vizinho: Bloco, caixas: readonly Caixa[], quadros: readonly Caixa[]): Op[] | null {
  const frames = doc.blocos.filter((f) => f.tipo === 'frame' && f.id !== vizinho.id && !f.travado && contem(f.caixa, vizinho.caixa))
  const mudam: Array<{ id: string; caixa: Caixa }> = []
  for (const f of frames) {
    const saem = caixas.filter((c) => !contem(f.caixa, c))
    if (saem.length === 0) continue
    const nova = envolver([f.caixa, ...saem.map((c) => ({ x: c.x - MARGEM, y: c.y - MARGEM, largura: c.largura + 2 * MARGEM, altura: c.altura + 2 * MARGEM }))])
    const alheios = [...doc.blocos.filter((b) => b.id !== f.id && !contem(f.caixa, b.caixa) && !contem(b.caixa, f.caixa)).map((b) => b.caixa), ...quadros]
    if (alheios.some((c) => cobre(nova, c) && !cobre(f.caixa, c))) return null
    mudam.push({ id: f.id, caixa: nova })
  }
  return mudam.length > 0 ? [{ op: 'mover', caixas: mudam }] : []
}

export const zAcima = (doc: DocumentoBlocos): number => doc.blocos.reduce((m, b) => Math.max(m, b.z), -1) + 1
