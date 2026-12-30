import { LIMITES_BLOCOS } from '../../../../shared/blocos'
import type { Op } from '../../../../shared/blocos/ops'
import type { RespostaAplicar } from '../../../../shared/ipcBlocos'

/**
 * O main aceita ate 200 operacoes por chamada. Mudar uma lousa inteira de uma vez passa disso: vai em partes, e a
 * resposta volta como uma so (um Ctrl+Z desfaz tudo).
 */
export async function aplicarEmLotes(ops: Op[], aplicar: (ops: Op[]) => Promise<RespostaAplicar>, tamanho: number = LIMITES_BLOCOS.opsPorChamada): Promise<RespostaAplicar> {
  if (ops.length <= tamanho) return aplicar(ops)
  const junta: RespostaAplicar = { inversas: [], recusadas: [] }
  for (let i = 0; i < ops.length; i += tamanho) {
    const r = await aplicar(ops.slice(i, i + tamanho))
    // a ultima operacao e a primeira a desfazer
    junta.inversas = [...r.inversas, ...junta.inversas]
    junta.recusadas.push(...r.recusadas.map((x) => ({ ...x, indice: x.indice + i })))
    if (r.aviso) return { ...junta, aviso: r.aviso }
  }
  return junta
}
