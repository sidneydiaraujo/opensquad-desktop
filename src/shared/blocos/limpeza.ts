// Conectores que perderam uma ponta (T39.1): o quadro fechou e a linha que ia ate ele nao tem mais aonde ir.
// O main confere ao carregar e ao tirar um quadro; a tela nunca decide isso sozinha.
import type { DocumentoBlocos } from '../blocos'

/** Ids dos conectores com ponta num quadro que nao existe mais. */
export function conectoresSemQuadro(doc: DocumentoBlocos, quadros: ReadonlySet<string>): string[] {
  return doc.conectores
    .filter((c) => [c.de, c.para].some((p) => p.tipo === 'quadro' && !quadros.has(p.id)))
    .map((c) => c.id)
}
