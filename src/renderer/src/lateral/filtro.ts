// Campo de busca das gavetas (F8a): filtra o que ja esta na tela, por nome, sem maiuscula nem acento.
// Funcoes puras; a arvore e o historico (arvore.ts, sessao.ts) nao mudam.
import type { Linha } from '../explorador/arvore'
import type { ItemHistorico } from './sessao'

/** Minuscula e sem acento: "Histórico" casa com "historico". */
export const normalizar = (texto: string): string =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

/** Vazio casa com tudo. */
export const casa = (texto: string, termo: string): boolean => {
  const t = normalizar(termo)
  return t === '' || normalizar(texto).includes(t)
}

/**
 * A arvore ja carregada so com o que casa pelo nome e o caminho ate la (as pastas de cima), na mesma ordem.
 * So enxerga o que foi lido: pasta nunca aberta nao tem filhos para achar. Linha de aviso ("Lendo...") sai.
 * Sem termo, devolve a lista como veio.
 */
export function filtrarLinhas(linhas: readonly Linha[], termo: string): readonly Linha[] {
  if (normalizar(termo) === '') return linhas
  const reais = linhas.filter((l) => !l.estado)
  const manter = new Set<string>()
  for (const l of reais) {
    if (l.nivel === 0 || !casa(l.nome, termo)) continue
    manter.add(`${l.repoId}|${l.relativo}`)
    // o caminho ate aqui: "a/b/c.md" puxa "a/b", "a" e a raiz do repositorio
    const partes = l.relativo.split('/')
    for (let i = partes.length - 1; i > 0; i--) manter.add(`${l.repoId}|${partes.slice(0, i).join('/')}`)
    manter.add(`${l.repoId}|`)
  }
  return reais.filter((l) => manter.has(`${l.repoId}|${l.relativo}`))
}

/** O historico filtrado pelo nome do quadro, a pasta ou a conta. */
export const filtrarItens = (itens: readonly ItemHistorico[], termo: string): ItemHistorico[] =>
  itens.filter((i) => casa(`${i.nome} ${i.pasta} ${i.conta}`, termo))
