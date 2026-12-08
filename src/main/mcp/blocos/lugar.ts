// Onde o desenho do agente nasce (F6, T42.2): um lugar livre perto de uma ancora, sem cobrir bloco nem quadro. Puro.
import type { Caixa } from '../../../shared/blocos'

/** Espaco livre em volta do desenho novo; o titulo do frame fica fora da caixa, em cima, e precisa de mais. */
export const FOLGA = 40
export const FAIXA_TITULO = 36

export function cruzam(a: Caixa, b: Caixa): boolean {
  return a.x < b.x + b.largura && b.x < a.x + a.largura && a.y < b.y + b.altura && b.y < a.y + a.altura
}

/** A caixa com a folga em volta e a faixa do titulo em cima. */
function comFolga(x: number, y: number, t: { largura: number; altura: number }): Caixa {
  return { x: x - FOLGA, y: y - FOLGA - FAIXA_TITULO, largura: t.largura + 2 * FOLGA, altura: t.altura + 2 * FOLGA + FAIXA_TITULO }
}

const PASSO = 200
const ANEIS = 30

/** Candidatos em ordem: a direita da ancora, embaixo, a esquerda, em cima; depois deslizando em aneis. */
function candidatos(t: { largura: number; altura: number }, perto: Caixa): Array<{ x: number; y: number }> {
  const direita = perto.x + perto.largura + FOLGA * 2
  const embaixo = perto.y + perto.altura + FOLGA * 2 + FAIXA_TITULO
  const esquerda = perto.x - t.largura - FOLGA * 2
  const emCima = perto.y - t.altura - FOLGA * 2 - FAIXA_TITULO
  const lista = [
    { x: direita, y: perto.y },
    { x: perto.x, y: embaixo },
    { x: esquerda, y: perto.y },
    { x: perto.x, y: emCima },
  ]
  for (let d = 1; d <= ANEIS; d++) {
    const passo = d * PASSO
    lista.push(
      { x: direita, y: perto.y + passo },
      { x: perto.x + passo, y: embaixo },
      { x: esquerda, y: perto.y + passo },
      { x: direita, y: perto.y - passo },
      { x: perto.x - passo, y: embaixo },
      { x: direita + passo, y: perto.y },
      { x: perto.x, y: embaixo + passo },
    )
  }
  return lista
}

/** Canto de cima a esquerda de uma caixa do tamanho dado que nao cobre nada de `ocupados` (com folga). */
export function lugarLivre(ocupados: readonly Caixa[], tamanho: { largura: number; altura: number }, perto: Caixa): { x: number; y: number } {
  for (const c of candidatos(tamanho, perto)) {
    const caixa = comFolga(c.x, c.y, tamanho)
    if (!ocupados.some((o) => cruzam(caixa, o))) return { x: Math.round(c.x), y: Math.round(c.y) }
  }
  // lousa cheia em volta: abaixo de tudo, que sempre esta livre
  const fundo = Math.max(perto.y + perto.altura, ...ocupados.map((o) => o.y + o.altura))
  return { x: Math.round(perto.x), y: Math.round(fundo + FOLGA * 2 + FAIXA_TITULO) }
}
