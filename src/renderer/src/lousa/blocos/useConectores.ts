import { useMemo, useRef } from 'react'
import type { DocumentoBlocos } from '../../../../shared/blocos'
import type { NoLousa } from '../nos'
import { chaveDosTamanhos, montarArestasConectores, tamanhosDaChave, tamanhosDosNos, type ArestaConector } from './arestasConectores'

/**
 * Arestas dos conectores (T39.3). O arraste muda a posicao dos nos, nao o tamanho: os tamanhos ficam num memo
 * sobre uma chave de texto, e as arestas so se remontam quando o documento ou um tamanho muda. A linha
 * acompanha o arraste sozinha, porque o React Flow passa o centro novo dos nos para o ConectorEdge.
 */
export function useConectores({ doc, nos }: { doc: DocumentoBlocos; nos: NoLousa[] }): ArestaConector[] {
  const chave = chaveDosTamanhos(tamanhosDosNos(nos))
  const tamanhos = useMemo(() => tamanhosDaChave(chave), [chave])
  const anteriores = useRef(new Map<string, ArestaConector>())
  return useMemo(() => {
    const arestas = montarArestasConectores(doc, tamanhos, anteriores.current)
    anteriores.current = new Map(arestas.map((a) => [a.id, a]))
    return arestas
  }, [doc, tamanhos])
}
