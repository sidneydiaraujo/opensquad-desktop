import type { OnEdgesChange } from '@xyflow/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Conector, DocumentoBlocos, Dobra, Ponta } from '../../../../shared/blocos'
import type { CamposConector } from '../../../../shared/blocos/ops'
import type { NoLousa } from '../nos'
import { chaveDosTamanhos, montarArestasConectores, tamanhosDaChave, tamanhosDosNos, type ArestaConector } from './arestasConectores'
import { ajusteDoMenu, selecaoDasArestas } from './opcoesConector'
import { ancorasDe, type AncoraNo } from './setaLivre'
import type { Enviar } from './useDesfazer'

export const AVISO_CONTEXTO = 'Ligado: o agente deste terminal agora pode ler este bloco.'

/** O que as alcas da seta fazem (Fatia 49). Cada uma e um passo de desfazer. */
export interface AcoesSeta {
  religar(id: string, novas: { de?: Ponta; para?: Ponta }): Promise<unknown>
  dobrar(id: string, dobra: Dobra | null): Promise<unknown>
  avisar(texto: string): void
  /** O "+" no meio: um bloco entra entre os dois (Fatia 53). */
  inserir(id: string): void
}

export interface Conectores {
  arestas: ArestaConector[]
  /** Nos invisiveis das pontas soltas: entram so no <ReactFlow>, nunca no estado dos nos. */
  ancoras: AncoraNo[]
  /** A seta recem-desenhada ja nasce escolhida, com as alcas a vista. */
  escolher(id: string): void
  /** Muda varias setas de uma vez (Fatia 55): um passo de desfazer. */
  mudar(setas: readonly Conector[], campos: (c: Conector) => CamposConector): void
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
export function useConectores({ doc, nos, enviar, avisar, inserir }: { doc: DocumentoBlocos; nos: NoLousa[]; enviar: Enviar } & Pick<AcoesSeta, 'avisar' | 'inserir'>): Conectores {
  const chave = chaveDosTamanhos(tamanhosDosNos(nos))
  const tamanhos = useMemo(() => tamanhosDaChave(chave), [chave])
  const anteriores = useRef(new Map<string, ArestaConector>())
  const acoes = useMemo<AcoesSeta>(
    () => ({
      religar: async (id, novas) => {
        const antes = docRef.current.conectores.find((c) => c.id === id)
        const r = await enviar([{ op: 'religar', id, ...novas }])
        // a seta passou a ligar um bloco a um terminal: o agente dali comeca a ler o bloco (D81), e isso se diz
        const [de, para] = [novas.de ?? antes?.de, novas.para ?? antes?.para]
        const contexto = (a?: Ponta, b?: Ponta): boolean => !!a && !!b && ((a.tipo === 'quadro' && b.tipo === 'bloco') || (a.tipo === 'bloco' && b.tipo === 'quadro'))
        if (r && r.inversas.length > 0 && contexto(de, para) && !contexto(antes?.de, antes?.para)) avisar(AVISO_CONTEXTO)
        return r
      },
      dobrar: (id, dobra) => enviar([{ op: 'ajustarConector', id, campos: { dobra } }]),
      avisar,
      inserir,
    }),
    [enviar, avisar, inserir],
  )
  const ancoras = useMemo(() => ancorasDe(doc), [doc])
  const montadas = useMemo(() => {
    const arestas = montarArestasConectores(doc, tamanhos, anteriores.current, acoes)
    anteriores.current = new Map(arestas.map((a) => [a.id, a]))
    return arestas
  }, [doc, tamanhos, acoes])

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
  const escolher = useCallback((id: string) => setMarcadas(new Set([id])), [])
  const mudar = useCallback<Conectores['mudar']>(
    (setas, campos) => {
      const ops = setas.flatMap((c) => ajusteDoMenu(c, campos(c)) ?? [])
      if (ops.length > 0) void enviar(ops)
    },
    [enviar],
  )
  return { arestas, ancoras, aoMudarArestas, selecionadas, escolher, mudar }
}
