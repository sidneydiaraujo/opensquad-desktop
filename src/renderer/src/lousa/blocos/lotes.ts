// O que um agente desenhou na lousa (F6, T42.5): os blocos que chegam pelo `blocos:mudou` com origem de
// agente, agrupados por lote (uma chamada do criar_blocos), para a tela dizer "criou N blocos · Desfazer". Puro.
import type { Op } from '../../../../shared/blocos/ops'

export interface LoteAgente {
  quadroId: string
  lote: string
  ids: string[]
}

/** Um aviso por quadro: as chamadas seguidas do mesmo agente somam, e o "Desfazer" tira todas. */
export interface AvisoDeLote {
  quadroId: string
  lotes: string[]
  ids: string[]
}

/** Os blocos criados por agente nestas operacoes, por lote. O que e do usuario ou de template fica de fora. */
export function lotesDoAgente(ops: Op[]): LoteAgente[] {
  const porLote = new Map<string, LoteAgente>()
  for (const op of ops) {
    if (op.op !== 'criar' || op.bloco.origem.de !== 'agente') continue
    const { quadroId, lote } = op.bloco.origem
    const atual = porLote.get(lote) ?? { quadroId, lote, ids: [] }
    atual.ids.push(op.bloco.id)
    porLote.set(lote, atual)
  }
  return [...porLote.values()]
}

/** Junta os lotes novos aos avisos abertos. Lote ja visto nao volta a avisar: o Ctrl+Z depois do "Desfazer"
 * recria os mesmos blocos, com o mesmo lote, e isso nao e o agente desenhando de novo. */
export function somarLotes(
  avisos: AvisoDeLote[],
  novos: LoteAgente[],
  vistos: ReadonlySet<string>,
): { avisos: AvisoDeLote[]; vistos: Set<string> } {
  const proximos = new Set(vistos)
  let saida = avisos
  for (const n of novos) {
    if (proximos.has(n.lote)) continue
    proximos.add(n.lote)
    const i = saida.findIndex((a) => a.quadroId === n.quadroId)
    const aviso = i >= 0 ? saida[i]! : { quadroId: n.quadroId, lotes: [], ids: [] }
    const junto = { quadroId: n.quadroId, lotes: [...aviso.lotes, n.lote], ids: [...aviso.ids, ...n.ids] }
    saida = i >= 0 ? saida.map((a, k) => (k === i ? junto : a)) : [...saida, junto]
  }
  return { avisos: saida, vistos: proximos }
}

/** A frase do aviso: "Revisor criou 5 blocos". */
export function fraseDoLote(nome: string, total: number): string {
  return `${nome} criou ${total} ${total === 1 ? 'bloco' : 'blocos'}`
}
