// Quem anda junto quando um bloco e arrastado (Fatia 53): o que esta no frame, o grupo dele e o ramo que ele guarda. Puro.
import type { Bloco, DocumentoBlocos } from '../../../../shared/blocos'
import { dentroDoFrame } from '../../../../shared/blocos/geometria'
import { ramosInteiros } from '../../../../shared/blocos/ramos'

/** Os outros que vao com `id`, sem ele. Bloco travado nunca anda. `aberto`: nesse grupo cada um anda sozinho. */
export function vaoJunto(doc: DocumentoBlocos, id: string, aberto: string | null): string[] {
  const porId = new Map(doc.blocos.map((b) => [b.id, b]))
  const guardados = ramosInteiros(doc)
  const vao = new Set([id])
  const doGrupo = (b: Bloco): string[] => (b.grupo && b.grupo !== aberto ? doc.blocos.filter((o) => o.grupo === b.grupo).map((o) => o.id) : [])
  for (const i of vao) {
    const b = porId.get(i)
    if (!b) continue
    for (const o of [...(b.tipo === 'frame' ? dentroDoFrame(b, doc.blocos) : []), ...doGrupo(b), ...(guardados.get(i) ?? [])]) if (!porId.get(o)?.travado) vao.add(o)
  }
  vao.delete(id)
  return [...vao]
}

/** Copia sem o que e so do original: vazia de etiqueta, solta de grupo, destravada e com o ramo aberto. */
export function semArrumacao<B extends Bloco>(b: B): B {
  const copia = { ...b } as Record<string, unknown>
  for (const campo of ['etiquetas', 'grupo', 'travado', 'recolhido', 'soFrente', 'soltos']) delete copia[campo]
  return copia as unknown as B
}
