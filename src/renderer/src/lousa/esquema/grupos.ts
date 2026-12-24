// Escolher um bloco agrupado escolhe o grupo (Fatia 53). Puro: mexe so nas mudancas de selecao do React Flow.
import type { NodeChange } from '@xyflow/react'
import type { Bloco } from '../../../../shared/blocos'
import type { NoLousa } from '../nos'

type Mudancas = NodeChange<NoLousa>[]

interface Contexto {
  blocos: readonly Bloco[]
  /** Quem esta escolhido na tela. */
  escolhidos: ReadonlySet<string>
  /** Quem o React Flow acha escolhido depois destas mudancas: com o laco puxado, ele conta so quem esta no laco. */
  noFlow: ReadonlySet<string>
  /** O grupo em que se entrou com dois cliques: dentro dele, cada bloco se escolhe sozinho. */
  aberto: string | null
}

/** O conjunto depois das mudancas de selecao. */
export function depoisDaSelecao(antes: ReadonlySet<string>, mudancas: Mudancas): Set<string> {
  const depois = new Set(antes)
  for (const m of mudancas) if (m.type === 'select') depois[m.selected ? 'add' : 'delete'](m.id)
  return depois
}

/** Um membro escolhido escolhe todos; tirar um tira todos (no laco, o grupo so sai quando nenhum esta mais nele). */
export function comGrupos(mudancas: Mudancas, { blocos, escolhidos, noFlow, aberto }: Contexto, laco: boolean): Mudancas {
  const tocados = new Set(mudancas.flatMap((m) => (m.type === 'select' ? [m.id] : [])))
  if (tocados.size === 0) return mudancas
  const membros = new Map<string, string[]>()
  for (const b of blocos) if (b.grupo && b.grupo !== aberto && !b.travado) membros.set(b.grupo, [...(membros.get(b.grupo) ?? []), b.id])
  const quer = new Map<string, boolean>()
  for (const ids of membros.values()) {
    const mexidos = ids.filter((i) => tocados.has(i))
    if (mexidos.length === 0) continue
    const fica = laco ? ids.some((i) => noFlow.has(i)) : mexidos.some((i) => noFlow.has(i))
    for (const i of ids) quer.set(i, fica)
  }
  if (quer.size === 0) return mudancas
  const outras = mudancas.filter((m) => m.type !== 'select' || !quer.has(m.id))
  // o tocado vai sempre, mesmo sem mudar: o React Flow ja o anotou do jeito dele e precisa ouvir a resposta
  const doGrupo = [...quer].filter(([id, v]) => tocados.has(id) || escolhidos.has(id) !== v)
  return [...outras, ...doGrupo.map(([id, selected]) => ({ type: 'select' as const, id, selected }))]
}

/** O grupo aberto continua aberto enquanto se escolhe dentro dele. */
export function abertoDepois(mudancas: Mudancas, blocos: readonly Bloco[], aberto: string | null): string | null {
  if (!aberto) return null
  const entram = new Set(mudancas.flatMap((m) => (m.type === 'select' && m.selected ? [m.id] : [])))
  const saem = mudancas.some((m) => m.type === 'select' && !m.selected)
  if (entram.size === 0) return saem ? null : aberto
  return blocos.some((b) => entram.has(b.id) && b.grupo === aberto) ? aberto : null
}
