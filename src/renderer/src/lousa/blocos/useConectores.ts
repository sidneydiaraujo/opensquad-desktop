import type { OnEdgesChange } from '@xyflow/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { DocumentoBlocos } from '../../../../shared/blocos'
import type { NoLousa } from '../nos'
import { chaveDosTamanhos, montarArestasConectores, tamanhosDaChave, tamanhosDosNos, type ArestaConector } from './arestasConectores'
import { selecaoDasArestas } from './opcoesConector'

export interface Conectores {
  arestas: ArestaConector[]
  /** Clique numa linha, no vazio ou num no: o React Flow diz quem fica selecionado (T39.5). */
  aoMudarArestas: OnEdgesChange
  /** As linhas de conector selecionadas agora (o Delete le na hora). */
  selecionadas(): Array<{ id: string; type: 'conector' }>
}

/**
 * Arestas dos conectores (T39.3). O arraste muda a posicao dos nos, nao o tamanho: os tamanhos ficam num memo
 * sobre uma chave de texto, e as arestas so se remontam quando o documento ou um tamanho muda. A linha
 * acompanha o arraste sozinha, porque o React Flow passa o centro novo dos nos para o ConectorEdge.
 * A selecao (T39.5) mora aqui: as arestas sao controladas, e sem guardar o `select` a linha nunca ficaria marcada.
 */
export function useConectores({ doc, nos }: { doc: DocumentoBlocos; nos: NoLousa[] }): Conectores {
  const chave = chaveDosTamanhos(tamanhosDosNos(nos))
  const tamanhos = useMemo(() => tamanhosDaChave(chave), [chave])
  const anteriores = useRef(new Map<string, ArestaConector>())
  const montadas = useMemo(() => {
    const arestas = montarArestasConectores(doc, tamanhos, anteriores.current)
    anteriores.current = new Map(arestas.map((a) => [a.id, a]))
    return arestas
  }, [doc, tamanhos])

  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set())
  const docRef = useRef(doc)
  useEffect(() => {
    docRef.current = doc
  })
  const aoMudarArestas = useCallback<OnEdgesChange>((mudancas) => {
    const existe = (id: string): boolean => docRef.current.conectores.some((c) => c.id === id)
    setMarcadas((atual) => selecaoDasArestas(atual, mudancas, existe))
  }, [])

  const arestas = useMemo(
    () => (marcadas.size === 0 ? montadas : montadas.map((a) => (marcadas.has(a.id) ? { ...a, selected: true } : a))),
    [montadas, marcadas],
  )
  // linha que saiu do documento (Delete, Ctrl+Z) nao conta mais
  const vivas = useRef<string[]>([])
  useEffect(() => {
    vivas.current = arestas.filter((a) => a.selected).map((a) => a.id)
  })
  const selecionadas = useCallback(() => vivas.current.map((id) => ({ id, type: 'conector' as const })), [])
  return { arestas, aoMudarArestas, selecionadas }
}
