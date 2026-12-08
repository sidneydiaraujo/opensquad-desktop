// O que o main precisa saber do tema da tela (F1b): o nome e a cor de fundo da janela, para ela nascer
// na cor do tema salvo (sem piscar escuro antes do claro). Os valores repetem `chao` de
// renderer/temas/claro.ts e escuro.ts; renderer/temas/janela.test.ts garante que continuam iguais.

export const TEMAS_DA_JANELA = ['claro', 'escuro'] as const
export type TemaDaJanela = (typeof TEMAS_DA_JANELA)[number]

export const TEMA_DA_JANELA_PADRAO: TemaDaJanela = 'claro'

/** Cor de fundo da janela do Electron (o que aparece antes de a tela pintar). */
export const FUNDO_DA_JANELA: Record<TemaDaJanela, string> = {
  claro: '#F7F6F2',
  escuro: '#17181B',
}
