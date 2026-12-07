// Formato de um template da biblioteca (F5, T41.1): dado puro, com a caixa de cada bloco relativa ao canto de cima
// a esquerda do template. Quem poe na lousa e o `instanciar`. Desenho em docs/discovery/espaco-planejamento/04-experiencia.md 4.
import type { Bloco, Conector } from '../blocos'

export type Categoria = 'planejar' | 'fluxos' | 'retros' | 'paineis'

export const CATEGORIAS: ReadonlyArray<{ id: Categoria; nome: string }> = [
  { id: 'planejar', nome: 'Planejar' },
  { id: 'fluxos', nome: 'Fluxos e mapas' },
  { id: 'retros', nome: 'Retros' },
  { id: 'paineis', nome: 'Painéis' },
]

type SemId<T> = T extends unknown ? Omit<T, 'id' | 'z' | 'rev' | 'origem'> : never

/** Bloco do molde: `chave` liga as setas; `frame` (chave de um frame) diz onde ele mora, e o teste confere. */
export type BlocoModelo = SemId<Bloco> & { chave: string; frame?: string }

export interface LigacaoModelo {
  de: string
  para: string
  rotulo?: string
  estilo?: Conector['estilo']
}

export interface Template {
  id: string
  nome: string
  categoria: Categoria
  /** Uma linha para o painel, ex.: "3 colunas · 6 cartões". */
  resumo: string
  /** As 2 perguntas prontas do popover "Mandar ao agente". */
  perguntas: readonly [string, string]
  blocos: readonly BlocoModelo[]
  ligacoes: readonly LigacaoModelo[]
}
