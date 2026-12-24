// Barra de ferramentas da lousa (0.4.19, desenho em docs/discovery/espaco-planejamento/04-experiencia.md §1).
// Puro: a lista de botoes, em grupos, com o nome que aparece na dica. Quem age e a BarraFerramentas.
import type { Gaveta } from '../../lateral/gaveta'
import type { FerramentaDeDesenho } from '../foco'
import type { ModoLousa } from '../modoLousa'

export type IdFerramenta = 'novo-quadro' | 'selecionar' | 'mover' | FerramentaDeDesenho | 'templates' | 'lista' | 'desfazer' | 'refazer' | 'procurar' | 'atalhos'

export interface Ferramenta {
  id: IdFerramenta
  /** Dica a direita do botao. So cita atalho que existe (teclasLousa.ts). */
  titulo: string
}

/** Os tres botoes do alto da barra (F8a, foto inicio.png): cada um abre uma gaveta da lateral. */
export const BOTOES_GAVETA: readonly { gaveta: Gaveta; titulo: string }[] = [
  { gaveta: 'quadros', titulo: 'Quadros e pastas' },
  { gaveta: 'historico', titulo: 'Histórico de sessões' },
  { gaveta: 'arquivos', titulo: 'Arquivos do repositório' },
]

/** Grupos separados por um traco (foto inicio.png): novo quadro; modo; criar e templates; desfazer. */
export const GRUPOS: readonly (readonly Ferramenta[])[] = [
  // T44.3: grupo proprio (e uma acao, nao um modo): a mesma janela do duplo clique, com o quadro no centro da vista
  [{ id: 'novo-quadro', titulo: 'Novo quadro (ou dois cliques na lousa)' }],
  [
    { id: 'selecionar', titulo: 'Selecionar: arrastar no vazio seleciona (V)' },
    { id: 'mover', titulo: 'Mão: arrastar no vazio move a vista (V)' },
  ],
  [
    { id: 'sticky', titulo: 'Sticky (N): clique ou arraste na lousa' },
    { id: 'texto', titulo: 'Texto (T): clique onde vai escrever' },
    { id: 'forma', titulo: 'Forma (S): arraste na lousa para o tamanho' },
    { id: 'seta', titulo: 'Seta (L): puxe de um lugar a outro; sobre um bloco, ela gruda' },
    { id: 'frame', titulo: 'Frame (F): arraste na lousa para o tamanho' },
    { id: 'templates', titulo: 'Templates' },
    { id: 'lista', titulo: 'Lista vira blocos: cole tópicos ou uma tabela' },
  ],
  [
    { id: 'desfazer', titulo: 'Desfazer (Ctrl+Z)' },
    { id: 'refazer', titulo: 'Refazer (Ctrl+Y)' },
    { id: 'procurar', titulo: 'Procurar na lousa (Ctrl+F)' },
    { id: 'atalhos', titulo: 'Atalhos (?)' },
  ],
]

/**
 * Aceso: a ferramenta de criar armada (0.4.20) ou, sem ela, o modo atual. Armar e um tiro so: depois de
 * desenhar o bloco a ferramenta volta ao modo.
 */
export const ferramentaAtiva = (id: IdFerramenta, modo: ModoLousa, armada: FerramentaDeDesenho | null = null): boolean =>
  armada ? id === armada : id === modo

const CRIAR: ReadonlySet<string> = new Set<FerramentaDeDesenho>(['sticky', 'texto', 'forma', 'frame', 'seta'])

/** O botao arma a ferramenta de desenhar o bloco (0.4.20); o Ctrl+K "Novo sticky" segue criando no centro. */
export const criaBloco = (id: IdFerramenta): id is FerramentaDeDesenho => CRIAR.has(id)
