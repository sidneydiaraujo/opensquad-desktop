// Busca e chip de categoria do painel de templates (T41.3). Puro.
import type { Categoria, Template } from '../../../../shared/templates/tipo'

export type Chip = 'todos' | Categoria

/** Minusculas e sem acento: "Retrospectiva" casa com "retrospectíva" e "PAINEL". */
export function semAcento(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/** Templates do chip cujo nome ou resumo tem todas as palavras da busca, na ordem da biblioteca. */
export function filtrarTemplates(lista: readonly Template[], busca: string, chip: Chip): Template[] {
  const palavras = semAcento(busca).split(/\s+/).filter(Boolean)
  return lista.filter((t) => {
    if (chip !== 'todos' && t.categoria !== chip) return false
    const onde = semAcento(`${t.nome} ${t.resumo}`)
    return palavras.every((p) => onde.includes(p))
  })
}
