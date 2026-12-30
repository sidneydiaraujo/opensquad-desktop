// Caixas que abrem num ponto da tela (menu da seta, menu da ponta solta): fechar por fora e caber na janela.
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'

/** Fecha com Esc ou com um clique fora da caixa (como o MenuLinha do time). */
export function useFecharFora(aoFechar: () => void) {
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const fora = (e: MouseEvent): void => {
      if (!caixa.current?.contains(e.target as Node)) aoFechar()
    }
    const esc = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape' || (e.target as Element | null)?.tagName === 'INPUT') return
      // o primeiro Esc fecha so o menu: a seta continua escolhida, com as alcas a vista (Fatia 49)
      e.stopPropagation()
      aoFechar()
    }
    document.addEventListener('mousedown', fora)
    document.addEventListener('keydown', esc, true)
    return () => {
      document.removeEventListener('mousedown', fora)
      document.removeEventListener('keydown', esc, true)
    }
  }, [aoFechar])
  return caixa
}

/** Vao entre o clique e o menu, para ele nao cobrir a alca de curvar; e entre o menu e a borda da janela. */
const VAO = 16

/** O menu sempre inteiro dentro da janela: perto do rodape ou da direita, ele abre para o outro lado do clique. */
export function useCaberNaJanela(caixa: RefObject<HTMLDivElement | null>, x: number, y: number): { left: number; top: number } {
  const [lugar, setLugar] = useState({ left: x + VAO, top: y + VAO })
  useLayoutEffect(() => {
    const r = caixa.current?.getBoundingClientRect()
    if (!r) return
    const eixo = (p: number, tamanho: number, janela: number): number =>
      p + VAO + tamanho + VAO / 2 <= janela ? p + VAO : Math.max(VAO / 2, Math.min(p - VAO - tamanho, janela - tamanho - VAO / 2))
    setLugar({ left: eixo(x, r.width, window.innerWidth), top: eixo(y, r.height, window.innerHeight) })
  }, [caixa, x, y])
  return lugar
}
