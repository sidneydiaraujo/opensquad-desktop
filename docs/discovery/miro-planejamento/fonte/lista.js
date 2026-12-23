// Texto colado -> itens. Tabela (com Tab) vira uma celula por item; recuo diz de quem o item e filho. Puro.
const LIMITE = 100
export function lerLista(texto) {
  const linhas = texto.replace(/\r/g, '').split('\n').filter((l) => l.trim())
  if (linhas.some((l) => /\S\t+\S/.test(l))) return linhas.flatMap((l) => l.split('\t')).map((t) => t.trim()).filter(Boolean).slice(0, LIMITE).map((t) => ({ texto: t, pai: null }))
  const pilha = []
  return linhas.slice(0, LIMITE).map((l, i) => {
    const titulo = l.match(/^(#{1,6})\s+/)
    const recuo = titulo ? titulo[1].length - 20 : l.match(/^\s*/)[0].replace(/\t/g, '    ').length
    while (pilha.length && pilha.at(-1).recuo >= recuo) pilha.pop()
    const pai = pilha.at(-1)?.i ?? null
    pilha.push({ recuo, i })
    return { texto: l.trim().replace(/^(#{1,6}|[-*•+]|\d+[.)])\s+/, '').replace(/^\[[ xX]\]\s*/, '').replace(/\*\*/g, ''), pai }
  })
}
export const temRecuo = (itens) => itens.some((i) => i.pai !== null)
