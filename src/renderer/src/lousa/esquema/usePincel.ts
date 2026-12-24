import { useEffect } from 'react'
import { pincel } from './janelas'

/**
 * Com o pincel na mao (Fatia 53), clicar num bloco passa o visual nele em vez de escolher ou escrever; clicar fora ou Esc
 * larga o pincel. Na descida: o React Flow nem chega a ver o clique.
 */
export function usePincel(pincelar: (id: string) => void): void {
  const naMao = pincel.useValor()
  useEffect(() => {
    if (!naMao) return
    document.documentElement.dataset.pincel = 'sim'
    const parar = (e: Event): void => {
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    const apertar = (e: PointerEvent): void => {
      const no = (e.target as Element).closest('.react-flow__node-bloco')
      if (e.button !== 0) return
      if (!no) return pincel.por(false)
      parar(e)
      pincelar(no.getAttribute('data-id') ?? '')
    }
    const clique = (e: Event): void => {
      if ((e.target as Element).closest('.react-flow__node-bloco')) parar(e)
    }
    const tecla = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      parar(e)
      pincel.por(false)
    }
    const cliques = ['mousedown', 'click', 'dblclick'] as const
    window.addEventListener('pointerdown', apertar, true)
    window.addEventListener('keydown', tecla, true)
    cliques.forEach((c) => window.addEventListener(c, clique, true))
    return () => {
      delete document.documentElement.dataset.pincel
      window.removeEventListener('pointerdown', apertar, true)
      window.removeEventListener('keydown', tecla, true)
      cliques.forEach((c) => window.removeEventListener(c, clique, true))
    }
  }, [naMao, pincelar])
}
