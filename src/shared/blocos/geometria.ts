// Geometria dos blocos (T39.6, movida para o shared na T40.1): quem cabe dentro de quem. Puro; a tela (frames) e o
// main (contexto para o agente) usam.
import type { Bloco, Caixa } from '../blocos'

/** A caixa `c` esta inteira dentro da caixa `f` (borda inclusive). */
export function contem(f: Caixa, c: Caixa): boolean {
  return c.x >= f.x && c.y >= f.y && c.x + c.largura <= f.x + f.largura && c.y + c.altura <= f.y + f.altura
}

/** Ids dos blocos inteiros dentro do frame (caixa contida, inclusive frames menores e o que esta dentro deles). */
export function dentroDoFrame(frame: Bloco, blocos: readonly Bloco[]): string[] {
  // caixa contida na do frame ja inclui frames menores e o que esta dentro deles (contencao e transitiva)
  return blocos.filter((b) => b.id !== frame.id && contem(frame.caixa, b.caixa)).map((b) => b.id)
}
