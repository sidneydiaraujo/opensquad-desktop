// Quem cuida de uma linha puxada na lousa (T39.4): o time (bolinha de saida do agente) ou o conector. Puro.
import type { Ponta } from '../../../shared/blocos'
import type { Posicao } from '../../../shared/model'
import { BOLINHA_ENTRADA, BOLINHA_SAIDA } from './linhas'

export type DonoDaLinha = 'time' | 'conector'

/** Arraste menor que isto e um clique: nada acontece. */
export const CLIQUE_PX = 10

/**
 * Quem cuida da linha que comecou neste no e neste handle: so as bolinhas do time sao 'time'. A de entrada
 * tambem: puxar dela ate a saida de outro agente sempre ligou o time, e nao pode virar conector.
 */
export function donoDaLinha(tipoNo: string | undefined, handleId: string | null | undefined): DonoDaLinha {
  return tipoNo === 'quadro' && (handleId === BOLINHA_SAIDA || handleId === BOLINHA_ENTRADA) ? 'time' : 'conector'
}

export type FimConector =
  | { faz: 'nada' }
  | { faz: 'avisar'; texto: string } // quadro -> quadro
  | { faz: 'ligar'; para: Ponta }
  | { faz: 'soltar'; ponto: Posicao } // soltou no vazio: a seta fica solta e a tela oferece um bloco na ponta (Fatia 55)

export const TEXTO_QUADRO_QUADRO = 'Para ligar dois terminais, use a bolinha do time.'

/** O que fazer quando a linha de conector e solta. `sobre`: no debaixo do ponteiro (id e tipo) ou null. */
export function fimDoConector(
  de: Ponta,
  sobre: { id: string; tipo: 'bloco' | 'quadro' } | null,
  ponto: Posicao,
  arrasto: number,
): FimConector {
  if (arrasto < CLIQUE_PX) return { faz: 'nada' }
  if (!sobre) return { faz: 'soltar', ponto }
  if (de.tipo !== 'livre' && sobre.id === de.id) return { faz: 'nada' }
  if (de.tipo === 'quadro' && sobre.tipo === 'quadro') return { faz: 'avisar', texto: TEXTO_QUADRO_QUADRO }
  return { faz: 'ligar', para: { tipo: sobre.tipo, id: sobre.id } }
}
