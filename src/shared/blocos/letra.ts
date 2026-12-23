// Tamanho da letra em qualquer bloco (Fatia 52). No documento continua a `escala` sobre a letra padrao de cada tipo
// (assim o que ja existe abre igual); a tela fala em px, como todo editor. Puro.
import { LIMITES_BLOCOS, type Bloco, type TamanhoTexto } from '../blocos'

const DO_TEXTO: Record<TamanhoTexto, number> = { p: 12, m: 15, g: 20, titulo: 28 }

/** A letra (px) do bloco sem escala nenhuma. */
export function letraPadrao(b: Bloco): number {
  return b.tipo === 'texto' ? DO_TEXTO[b.tamanho] : b.tipo === 'frame' ? 12 : 14
}

export const letraDoBloco = (b: Bloco): number => Math.round(letraPadrao(b) * (b.escala ?? 1))

/** Sem o campo, so a caixa de texto "titulo" e negrito (e o titulo do frame, que sempre foi e nao muda). */
export const negritoDoBloco = (b: Bloco): boolean => (b.tipo === 'frame' ? true : (b.negrito ?? (b.tipo === 'texto' && b.tamanho === 'titulo')))

/** Os tamanhos prontos do menu e os degraus do A- e A+. */
export const LETRAS: readonly number[] = [10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64, 80, 96]

/** O degrau seguinte (+1) ou anterior (-1) a partir de qualquer tamanho; nas pontas, fica. */
export function proximaLetra(px: number, sentido: 1 | -1): number {
  const achada = sentido === 1 ? LETRAS.find((l) => l > px) : [...LETRAS].reverse().find((l) => l < px)
  return achada ?? px
}

export interface CamposDaLetra {
  escala: number
  tamanho?: TamanhoTexto
  negrito?: boolean
}

/** O que mudar no bloco para a letra ficar com `px`. */
export function camposDaLetra(b: Bloco, px: number): CamposDaLetra {
  const { min, max } = LIMITES_BLOCOS.escala
  const escala = (base: number): number => Math.round(Math.min(max, Math.max(min, px / base)) * 1000) / 1000
  // um titulo de 28 px nao chega a 10 pela escala (minimo 0,5): troca a base e guarda o negrito dele
  if (b.tipo === 'texto' && px / letraPadrao(b) < min) return { tamanho: 'p', escala: escala(DO_TEXTO.p), negrito: negritoDoBloco(b) }
  return { escala: escala(letraPadrao(b)) }
}
