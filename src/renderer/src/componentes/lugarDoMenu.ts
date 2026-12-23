// Onde um menu abre em relacao ao botao dele. Puro.
export type LadoDoMenu = 'esquerda' | 'direita'

interface Tamanho {
  largura: number
  altura: number
}

const BORDA = 8

/** Embaixo do botao; sem espaco, em cima; sem espaco nos dois, encostado na borda. Nunca sai da janela. */
export function lugarDoMenu(
  botao: { left: number; right: number; top: number; bottom: number },
  menu: Tamanho,
  janela: Tamanho,
  lado: LadoDoMenu,
  vao: number,
): { x: number; y: number } {
  const x = lado === 'esquerda' ? botao.left : botao.right - menu.largura
  const embaixo = botao.bottom + vao
  const emCima = botao.top - vao - menu.altura
  const ultimo = janela.altura - menu.altura - BORDA
  const y = embaixo <= ultimo ? embaixo : emCima >= BORDA ? emCima : ultimo
  return { x: Math.round(Math.max(BORDA, Math.min(x, janela.largura - menu.largura - BORDA))), y: Math.round(Math.max(BORDA, y)) }
}
