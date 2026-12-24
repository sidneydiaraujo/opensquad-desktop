// As cinco pontas de seta (Fatia 53). O React Flow so sabe desenhar duas: aqui cada desenho x espessura vira um <marker>
// proprio, pintado com a cor da linha (`context-stroke`). O id e texto: o React Flow o usa como veio. Puro.
import { DESENHOS_PONTA, type Conector, type DesenhoPonta } from '../../../../shared/blocos'

export interface Desenho {
  /** viewBox 0 0 largura 10; a linha termina em `ref`. */
  largura: number
  ref: number
  d: string
  /** Traco em vez de preenchido, com esta grossura no viewBox. */
  traco?: number
  /** Tamanho em relacao a ponta comum. */
  escala: number
}

export const DESENHO: Record<DesenhoPonta, Desenho> = {
  seta: { largura: 10, ref: 8, d: 'M0 0L10 5L0 10z', escala: 1 },
  aberta: { largura: 10, ref: 8.5, d: 'M1 1L9 5L1 9', traco: 1.7, escala: 1 },
  bola: { largura: 10, ref: 8, d: 'M1 5a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z', escala: 0.8 },
  losango: { largura: 14, ref: 13, d: 'M0 5L7 1L14 5L7 9z', escala: 1 },
  traco: { largura: 10, ref: 7, d: 'M5 0L5 10', traco: 1.8, escala: 1 },
}

type Espessura = NonNullable<Conector['espessura']>
/** Altura da ponta em px da lousa. Fixa por espessura: a seta escolhida engrossa a linha, nao a ponta. */
export const ALTURA_PONTA: Record<Espessura, number> = { fina: 11, media: 14, grossa: 21 }

export const idDaPonta = (ponta: DesenhoPonta = 'seta', espessura: Espessura = 'media'): string => `ponta-${ponta}-${espessura}`

export const TODAS_AS_PONTAS = DESENHOS_PONTA.flatMap((ponta) => (Object.keys(ALTURA_PONTA) as Espessura[]).map((espessura) => ({ ponta, espessura, id: idDaPonta(ponta, espessura) })))
