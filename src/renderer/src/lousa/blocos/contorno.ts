// Onde a seta encosta de verdade (Fatia 49): num losango ou num triangulo, a borda da caixa nao e a borda da forma.
// Puro. `em` corre de 0 a 1 ao longo do lado, a partir do canto de cima ou da esquerda.
import type { Lado, TipoForma } from '../../../../shared/blocos'
import type { Retangulo } from './pontas'

/** Quanto entrar da caixa ate a forma, nesse lado e nesse ponto. Forma sem conta propria encosta na caixa. */
export function recuo(forma: TipoForma | undefined, lado: Lado, em: number, largura: number, altura: number): number {
  const deitado = lado === 'cima' || lado === 'baixo'
  const fundo = deitado ? altura : largura // o quanto se pode entrar
  const doMeio = Math.min(1, Math.abs(2 * em - 1)) // 0 no meio do lado, 1 nos cantos
  switch (forma) {
    case 'elipse':
      return (fundo / 2) * (1 - Math.sqrt(1 - doMeio * doMeio))
    case 'losango':
      return (fundo / 2) * doMeio
    case 'hexagono':
      return deitado ? 0 : Math.min(largura * 0.2, altura * 0.58) * doMeio
    case 'paralelogramo':
      // esquerda: entra em cima; direita: entra embaixo
      return deitado ? 0 : largura * 0.2 * (lado === 'esquerda' ? 1 - em : em)
    default:
      return 0
  }
}

/** Ponto do lado, na borda da forma e `folga` px para fora (a ponta da seta nao some sob o bloco). */
export function pontoNaBorda(r: Retangulo, lado: Lado, em = 0.5, forma?: TipoForma, folga = 2): { x: number; y: number } {
  const w = Math.abs(r.largura)
  const h = Math.abs(r.altura)
  const dentro = recuo(forma, lado, em, w, h) - folga
  const x = r.cx - w / 2
  const y = r.cy - h / 2
  if (lado === 'cima') return { x: x + em * w, y: y + dentro }
  if (lado === 'baixo') return { x: x + em * w, y: y + h - dentro }
  if (lado === 'esquerda') return { x: x + dentro, y: y + em * h }
  return { x: x + w - dentro, y: y + em * h }
}

/** Miolo do bloco (metade do meio de cada medida): soltar ali volta a seta ao automatico. */
const MIOLO = 0.25
const NO_MEIO = 0.07

/** Onde a ponta fica presa quando e solta em `p`: o lado mais perto e a posicao nele; `{}` = automatico (no miolo). */
export function lugarDaPonta(r: Retangulo, p: { x: number; y: number }): { lado?: Lado; em?: number } {
  const u = (p.x - r.cx) / Math.max(1, r.largura) // -0,5 a 0,5
  const v = (p.y - r.cy) / Math.max(1, r.altura)
  if (Math.abs(u) < MIOLO && Math.abs(v) < MIOLO) return {}
  // distancia em px ate cada lado: a borda mais perto do mouse, nao a do angulo
  const faltaX = (0.5 - Math.abs(u)) * r.largura
  const faltaY = (0.5 - Math.abs(v)) * r.altura
  const lado: Lado = faltaX < faltaY ? (u < 0 ? 'esquerda' : 'direita') : v < 0 ? 'cima' : 'baixo'
  const cru = Math.min(1, Math.max(0, (lado === 'cima' || lado === 'baixo' ? u : v) + 0.5))
  const em = Math.abs(cru - 0.5) < NO_MEIO ? 0.5 : Math.min(0.96, Math.max(0.04, Math.round(cru * 100) / 100))
  return { lado, em }
}
