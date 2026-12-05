// Modo da lousa (T38.6): seta (selecionar) ou mao (mover a vista). Puro: quem guarda o modo e o useModoLousa.

export type ModoLousa = 'mover' | 'selecionar'

/** O que cada modo muda no React Flow. */
export interface PropsModo {
  selectionOnDrag: boolean
  /** true = arrastar com o esquerdo move a vista; [1, 2] = so o meio e o direito movem. */
  panOnDrag: boolean | number[]
}

/**
 * mover: o de hoje (arrastar no vazio move a vista, Shift+arrastar seleciona).
 * selecionar: arrastar no vazio desenha a selecao; meio e direito movem; Shift+arrastar tambem seleciona.
 */
export function propsDoModo(modo: ModoLousa): PropsModo {
  return modo === 'selecionar' ? { selectionOnDrag: true, panOnDrag: [1, 2] } : { selectionOnDrag: false, panOnDrag: true }
}

export const outroModo = (modo: ModoLousa): ModoLousa => (modo === 'mover' ? 'selecionar' : 'mover')

/** O title do botao diz o modo atual (o icone tambem: seta ou mao). */
export const tituloDoModo = (modo: ModoLousa): string => (modo === 'selecionar' ? 'Selecionar (V)' : 'Mover a vista (V)')
