// Letra que cresce com a caixa de texto (pedido do Sidney, 09/12): puxar pelo canto aumenta (ou diminui) a letra na
// mesma proporcao da largura, como no Miro; puxar pela lateral so muda a largura e o texto se reorganiza.
// A escala multiplica o tamanho escolhido na barra (p, m, g, titulo). Puro, menos o registro de quem esta no canto.
import { LIMITES_BLOCOS, type Bloco, type DocumentoBlocos } from '../../../../shared/blocos'
import type { Op } from '../../../../shared/blocos/ops'

const { min, max } = LIMITES_BLOCOS.escala

/** A escala gravada no bloco (1 quando nao tem, ou nao e caixa de texto). */
export function escalaDoBloco(b: Bloco): number {
  return b.tipo === 'texto' ? (b.escala ?? 1) : 1
}

/** A escala depois de puxar o canto de `larguraAntes` para `larguraDepois`, dentro dos limites, com 3 casas. */
export function escalaPeloCanto(escalaAntes: number, larguraAntes: number, larguraDepois: number): number {
  if (!(larguraAntes > 0) || !(larguraDepois > 0)) return escalaAntes
  const bruta = (escalaAntes * larguraDepois) / larguraAntes
  return Math.round(Math.min(max, Math.max(min, bruta)) * 1000) / 1000
}

/**
 * Os `atualizar` de escala das caixas de texto soltas pelo canto: vao na mesma chamada do `mover`, para um Ctrl+Z
 * desfazer tamanho e letra juntos. `larguras` e a largura nova de cada no que terminou.
 */
export function opsDeEscala(cantos: ReadonlySet<string>, larguras: ReadonlyMap<string, number>, doc: DocumentoBlocos): Op[] {
  const ops: Op[] = []
  for (const id of cantos) {
    const bloco = doc.blocos.find((b) => b.id === id)
    const largura = larguras.get(id)
    if (!bloco || bloco.tipo !== 'texto' || largura === undefined) continue
    const antes = escalaDoBloco(bloco)
    const escala = escalaPeloCanto(antes, bloco.caixa.largura, largura)
    if (escala !== antes) ops.push({ op: 'atualizar', id, revBase: bloco.rev, campos: { escala } })
  }
  return ops
}

// Quem comecou a puxar pelo canto: a alca marca no inicio, o fim do redimensionar (useBlocos) consome.
const noCanto = new Set<string>()
export const marcarCanto = (id: string): void => void noCanto.add(id)
/** Tira e devolve, dos ids dados, os que estavam sendo puxados pelo canto. */
export function consumirCantos(ids: Iterable<string>): Set<string> {
  const achados = new Set<string>()
  for (const id of ids) if (noCanto.delete(id)) achados.add(id)
  return achados
}
