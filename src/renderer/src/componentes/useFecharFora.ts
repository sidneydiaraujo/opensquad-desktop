import { useEffect } from 'react'

/**
 * Fecha um menu ou balao ao clicar fora dele ou apertar Esc. O clique e ouvido na descida (`true`): o React Flow para o
 * `mousedown` ao arrastar a lousa ou um quadro, e ele nunca subia ate a janela.
 */
export function useFecharFora(aberto: boolean, caixa: React.RefObject<HTMLElement | null>, fechar: () => void): void {
  useEffect(() => {
    if (!aberto) return
    const clique = (e: MouseEvent): void => {
      if (!caixa.current?.contains(e.target as Node)) fechar()
    }
    const tecla = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') fechar()
    }
    window.addEventListener('mousedown', clique, true)
    window.addEventListener('keydown', tecla)
    return () => {
      window.removeEventListener('mousedown', clique, true)
      window.removeEventListener('keydown', tecla)
    }
  }, [aberto, caixa, fechar])
}
