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
    { id: 'sticky', titulo: 'Sticky' },
    { id: 'texto', titulo: 'Texto' },
    { id: 'forma', titulo: 'Forma' },
    { id: 'frame', titulo: 'Frame' },
  ],
  [{ id: 'templates', titulo: 'Templates' }],
  [
    { id: 'desfazer', titulo: 'Desfazer (Ctrl+Z)' },
    { id: 'refazer', titulo: 'Refazer (Ctrl+Y)' },
  ],
]

/** So o botao do modo atual fica aceso: criar um bloco nao "prende" a ferramenta. */
export const ferramentaAtiva = (id: IdFerramenta, modo: ModoLousa): boolean => id === modo

const CRIAR: ReadonlySet<string> = new Set<TipoBlocoNovo>(['sticky', 'texto', 'forma', 'frame'])

/** O botao cria um bloco no centro da vista (o mesmo do Ctrl+K "Novo sticky"). */
export const criaBloco = (id: IdFerramenta): id is TipoBlocoNovo => CRIAR.has(id)
