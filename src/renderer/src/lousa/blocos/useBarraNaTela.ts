import { useStoreApi } from '@xyflow/react'
import { useLayoutEffect, type RefObject } from 'react'

/** A coluna das ferramentas, na esquerda, mais um respiro. */
const ESQUERDA = 74
const DIREITA = 12

/**
 * Quanto a barra anda para o lado (px) para caber entre a coluna de ferramentas e a borda da janela. `meio` e o meio dos
 * blocos escolhidos: com eles fora da vista a barra sai junto, em vez de ficar colada na beirada. Puro.
 */
export function desvioDaBarra(meio: number, largura: number, area: { esquerda: number; direita: number }): number {
  if (meio < area.esquerda || meio > area.direita) return 0
  const inicio = meio - largura / 2
  const ultimo = area.direita - DIREITA - largura
  return Math.round(Math.max(area.esquerda + ESQUERDA, Math.min(inicio, ultimo)) - inicio)
}

/** Mantem a barra da selecao inteira na tela, a cada movimento da lousa. Mexe so no estilo: nao redesenha nada. */
export function useBarraNaTela(barra: RefObject<HTMLElement | null>, chave: string): void {
  const loja = useStoreApi()
  useLayoutEffect(() => {
    let quadro = 0
    const ajustar = (): void => {
      quadro = 0
      const [el, area] = [barra.current, loja.getState().domNode?.getBoundingClientRect()]
      const pai = el?.parentElement?.getBoundingClientRect()
      if (!el || !area || !pai) return
      const x = desvioDaBarra(pai.left + pai.width / 2, el.offsetWidth, { esquerda: area.left, direita: area.right })
      el.style.left = `${x}px`
    }
    const marcar = (): void => void (quadro ||= requestAnimationFrame(ajustar))
    ajustar()
    marcar() // a NodeToolbar so tem o lugar certo depois do primeiro desenho
    const parar = loja.subscribe(marcar)
    return () => {
      parar()
      cancelAnimationFrame(quadro)
    }
  }, [barra, loja, chave])
}
