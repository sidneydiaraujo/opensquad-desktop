import type { NodeChange } from '@xyflow/react'
import { useMemo, useRef } from 'react'
import type { NoLousa } from '../nos'
import { escolher, type Base } from './base'
import { abertoDepois, comGrupos, depoisDaSelecao } from './grupos'
import { grupoAberto } from './janelas'

export interface EscolhaDeGrupos {
  /** As mudancas de selecao com o grupo inteiro. */
  expandir(m: NodeChange<NoLousa>[]): NodeChange<NoLousa>[]
  /** Dois cliques num bloco agrupado: entra no grupo e escolhe so ele. */
  abrir(id: string): void
  /** Vai no <ReactFlow>: o laco e o clique em bloco travado (que o React Flow nao escolhe sozinho). */
  fluxo: { onSelectionStart(): void; onSelectionEnd(): void; onNodeClick(e: React.MouseEvent, no: NoLousa): void }
}

export function useGrupos({ docRef, nosRef, setNos }: Pick<Base, 'docRef' | 'nosRef' | 'setNos'>): EscolhaDeGrupos {
  const laco = useRef(false)
  const noFlow = useRef<Set<string>>(new Set())
  return useMemo(
    () => ({
      expandir: (m) => {
        if (!m.some((x) => x.type === 'select')) return m
        const blocos = docRef.current.blocos
        const escolhidos = new Set(nosRef.current.filter((n) => n.selected).map((n) => n.id))
        noFlow.current = depoisDaSelecao(laco.current ? noFlow.current : escolhidos, m)
        const aberto = abertoDepois(m, blocos, grupoAberto.ler())
        if (aberto !== grupoAberto.ler()) grupoAberto.por(aberto)
        return comGrupos(m, { blocos, escolhidos, noFlow: noFlow.current, aberto }, laco.current)
      },
      abrir: (id) => {
        const grupo = docRef.current.blocos.find((b) => b.id === id)?.grupo
        if (!grupo) return
        grupoAberto.por(grupo)
        escolher({ setNos }, [id])
      },
      fluxo: {
        onSelectionStart: () => {
          laco.current = true
          noFlow.current = new Set()
        },
        onSelectionEnd: () => {
          laco.current = false
        },
        onNodeClick: (_, no) => {
          if (no.type === 'bloco' && no.data.bloco.travado) escolher({ setNos }, [no.id])
        },
      },
    }),
    [docRef, nosRef, setNos],
  )
}
