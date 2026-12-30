// Esconder e mostrar o ramo de um bloco (Fatia 55, D118). Um clique esconde o que esta a frente; com algo escondido, cada
// clique mostra o proximo, na ordem em que as setas foram criadas; dois cliques escondem tudo. Puro.
import type { DocumentoBlocos } from '../../../../shared/blocos'
import type { Op } from '../../../../shared/blocos/ops'
import { esconderia, guardadosPor, proximoPasso } from '../../../../shared/blocos/ramos'

export type ComoRecolher = 'passo' | 'tudo' | 'abrir'

const ABERTO = { recolhido: false, soFrente: false, soltos: 0 }

/** O que mandar ao main, ou a frase de por que nao ha o que fazer. */
export function opsRecolher(doc: DocumentoBlocos, id: string, como: ComoRecolher): Op[] | string {
  const b = doc.blocos.find((x) => x.id === id)
  if (!b || b.tipo === 'frame') return []
  const para = (campos: Extract<Op, { op: 'atualizar' }>['campos']): Op[] => [{ op: 'atualizar', id, revBase: b.rev, campos }]
  if (como === 'abrir') return para(ABERTO)
  if (como === 'passo' && guardadosPor(doc).has(id)) {
    const soltos = proximoPasso(doc, id)
    return para(soltos === null ? ABERTO : { soltos })
  }
  if (esconderia(doc, id, false) === 0) return 'Este bloco não tem nenhum outro ligado depois dele.'
  const soFrente = como === 'passo'
  if (soFrente && esconderia(doc, id, true) === 0) return 'Não há nada à frente deste bloco. Dois cliques escondem tudo que está ligado depois dele.'
  return para({ recolhido: true, soFrente, soltos: 0 })
}


