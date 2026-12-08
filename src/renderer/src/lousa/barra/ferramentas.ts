// Barra de ferramentas da lousa (0.4.19, desenho em docs/discovery/espaco-planejamento/04-experiencia.md §1).
// Puro: a lista de botoes, em grupos, com o nome que aparece na dica. Quem age e a BarraFerramentas.
import type { TipoBlocoNovo } from '../foco'
import type { ModoLousa } from '../modoLousa'

export type IdFerramenta = 'selecionar' | 'mover' | TipoBlocoNovo | 'templates' | 'desfazer' | 'refazer'

export interface Ferramenta {
  id: IdFerramenta
  /** Dica a direita do botao. So cita atalho que ja existe: os de uma letra (N, T, S, F, B) ficam para a F7. */
  titulo: string
}

/** Grupos separados por um traco: modo, criar, templates, desfazer. */
export const GRUPOS: readonly (readonly Ferramenta[])[] = [
  [
    { id: 'selecionar', titulo: 'Selecionar: arrastar no vazio seleciona (V)' },
    { id: 'mover', titulo: 'Mão: arrastar no vazio move a vista (V)' },
  ],
  [
    { id: 'sticky', titulo: 'Sticky: clique ou arraste na lousa' },
    { id: 'texto', titulo: 'Texto: clique onde vai escrever' },
    { id: 'forma', titulo: 'Forma: arraste na lousa para o tamanho' },
    { id: 'frame', titulo: 'Frame: arraste na lousa para o tamanho' },
  ],
  [{ id: 'templates', titulo: 'Templates' }],
  [
    { id: 'desfazer', titulo: 'Desfazer (Ctrl+Z)' },
    { id: 'refazer', titulo: 'Refazer (Ctrl+Y)' },
  ],
]

/**
 * Aceso: a ferramenta de criar armada (0.4.20) ou, sem ela, o modo atual. Armar e um tiro so: depois de
 * desenhar o bloco a ferramenta volta ao modo.
 */
export const ferramentaAtiva = (id: IdFerramenta, modo: ModoLousa, armada: TipoBlocoNovo | null = null): boolean =>
  armada ? id === armada : id === modo

const CRIAR: ReadonlySet<string> = new Set<TipoBlocoNovo>(['sticky', 'texto', 'forma', 'frame'])

/** O botao arma a ferramenta de desenhar o bloco (0.4.20); o Ctrl+K "Novo sticky" segue criando no centro. */
export const criaBloco = (id: IdFerramenta): id is TipoBlocoNovo => CRIAR.has(id)
