// As contas das operacoes da Fatia 53: trocar o tipo de um bloco e ajeitar muitas setas de uma vez. Puro; quem aplica
// e devolve a inversa e o ops.ts.
import type { Bloco, Conector, Dobra, Lado, PontaPresa } from '../blocos'

/** Onde uma ponta encosta no bloco; null = o app escolhe. */
export type LugarNoBloco = { lado: Lado; em?: number } | null

export interface SetaAjeitada {
  id: string
  de: LugarNoBloco
  para: LugarNoBloco
  dobra: Dobra | null
  auto: boolean
}

/** Valor simples por igualdade; lista e objeto pelo que tem dentro. */
export function iguais(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) return false
  const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>]
  const chaves = new Set([...Object.keys(x), ...Object.keys(y)])
  return [...chaves].every((k) => iguais(x[k], y[k]))
}

/** O bloco novo no lugar do antigo: id, caixa, camada e dono ficam. Frame nao vira nada, e nada vira frame. */
export function virarBloco(atual: Bloco, novo: Bloco): Bloco | null {
  if (atual.tipo === 'frame' || novo.tipo === 'frame') return null
  return { ...novo, id: atual.id, caixa: atual.caixa, z: atual.z, origem: atual.origem, rev: atual.rev + 1 }
}

const lugarDe = (p: Conector['de']): LugarNoBloco => (p.tipo === 'livre' || !p.lado ? null : { lado: p.lado, ...(p.em === undefined ? {} : { em: p.em }) })

function comLugar(p: Conector['de'], l: LugarNoBloco): Conector['de'] {
  if (p.tipo === 'livre') return p
  const so: PontaPresa = { tipo: p.tipo, id: p.id }
  return l ? { ...so, ...l } : so
}

const comoEsta = (c: Conector): SetaAjeitada => ({ id: c.id, de: lugarDe(c.de), para: lugarDe(c.para), dobra: c.dobra ?? null, auto: c.auto ?? false })

/** As setas com os lados novos, e como estavam as que mudaram. O dono da seta nao muda: ela liga os mesmos blocos. */
export function ajeitarSetas(conectores: Conector[], setas: readonly SetaAjeitada[]): { conectores: Conector[]; antes: SetaAjeitada[] } {
  const porId = new Map(setas.map((s) => [s.id, s]))
  const antes: SetaAjeitada[] = []
  const depois = conectores.map((c) => {
    const s = porId.get(c.id)
    if (!s || iguais(comoEsta(c), s)) return c
    antes.push(comoEsta(c))
    const { dobra: _d, auto: _a, ...resto } = c
    return { ...resto, de: comLugar(c.de, s.de), para: comLugar(c.para, s.para), ...(s.dobra ? { dobra: s.dobra } : {}), ...(s.auto ? { auto: true } : {}) }
  })
  return { conectores: depois, antes }
}
