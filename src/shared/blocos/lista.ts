// Texto colado -> itens de lista (Fatia 53). Tabela (com Tab entre as palavras) vira uma celula por item; o recuo diz de
// quem cada item e filho; titulos `#` do markdown tambem contam como nivel. Puro.
export interface ItemLista {
  texto: string
  /** Posicao do item de cima, ou null se ele e o comeco. */
  pai: number | null
}

export const MAXIMO_LISTA = 90

const semMarca = (l: string): string =>
  l
    .trim()
    .replace(/^(#{1,6}|[-*•+]|\d+[.)])\s+/, '')
    .replace(/^\[[ xX]\]\s*/, '')
    .replace(/\*\*/g, '')

export function lerLista(texto: string): ItemLista[] {
  const linhas = texto.replace(/\r/g, '').split('\n').filter((l) => l.trim())
  if (linhas.some((l) => /\S\t+\S/.test(l))) {
    return linhas
      .flatMap((l) => l.split('\t'))
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => ({ texto: t, pai: null }))
  }
  const pilha: Array<{ recuo: number; i: number }> = []
  return linhas.map((l, i) => {
    const titulo = /^(#{1,6})\s+/.exec(l)?.[1]
    // o titulo fica sempre acima dos itens que vem depois dele
    const recuo = titulo ? titulo.length - 20 : (/^\s*/.exec(l)?.[0] ?? '').replace(/\t/g, '    ').length
    while (pilha.length > 0 && pilha[pilha.length - 1]!.recuo >= recuo) pilha.pop()
    const pai = pilha[pilha.length - 1]?.i ?? null
    pilha.push({ recuo, i })
    return { texto: semMarca(l), pai }
  })
}

export const temRecuo = (itens: readonly ItemLista[]): boolean => itens.some((i) => i.pai !== null)
