import type { Bloco, Conector, DocumentoBlocos } from '../../../../shared/blocos'
import { ocultos } from '../../../../shared/blocos/ramos'

/**
 * As setas que a barra da selecao muda (Fatia 55): as escolhidas e as que ligam so blocos escolhidos. Com a lousa
 * inteira escolhida, entram tambem as soltas nas duas pontas, que nao tem bloco nenhum.
 */
export function setasDaSelecao(doc: DocumentoBlocos, blocos: readonly Bloco[], arestas: ReadonlyArray<{ id: string; selected?: boolean }>): Conector[] {
  if (blocos.length === 0 || doc.conectores.length === 0) return []
  const ids = new Set(blocos.map((b) => b.id))
  const marcadas = new Set(arestas.filter((a) => a.selected).map((a) => a.id))
  const dentro = (p: Conector['de']): boolean => p.tipo === 'livre' || (p.tipo === 'bloco' && ids.has(p.id))
  let fora: Set<string> | null = null
  const tudo = (): boolean => {
    fora ??= ocultos(doc)
    return doc.blocos.every((b) => ids.has(b.id) || b.travado || fora!.has(b.id))
  }
  return doc.conectores.filter((c) => {
    if (marcadas.has(c.id)) return true
    if (c.de.tipo === 'livre' && c.para.tipo === 'livre') return blocos.length > 1 && tudo()
    return dentro(c.de) && dentro(c.para)
  })
}
