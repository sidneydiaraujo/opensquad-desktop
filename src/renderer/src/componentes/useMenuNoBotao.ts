import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { lugarDoMenu, type LadoDoMenu } from './lugarDoMenu'
import { useFecharFora } from './useFecharFora'

interface Opcoes {
  largura: number
  /** Qual borda do botao o menu acompanha. */
  lado?: LadoDoMenu
  /** Espaco entre o botao e o menu. */
  vao?: number
  /** Trabalhando: nao fecha com clique fora nem com a lousa andando (vai junto do botao). */
  preso?: boolean
  aoFechar?(): void
}

/**
 * Menu em portal que nasce de um botao do quadro (modelo, conta, "+"): abre encostado nele, sobe quando nao cabe
 * embaixo e fecha quando o botao sai do lugar (lousa arrastada, zoom, quadro movido). Sem isto ele ficava parado na
 * janela, por cima de outros quadros (print do Sidney, 20/12/2026).
 */
export function useMenuNoBotao({ largura, lado = 'esquerda', vao = 4, preso = false, aoFechar }: Opcoes): {
  aberto: boolean
  menu: RefObject<HTMLDivElement | null>
  estilo: CSSProperties
  abrir(botao: HTMLElement): void
  fechar(): void
} {
  const [botao, setBotao] = useState<HTMLElement | null>(null)
  const [lugar, setLugar] = useState<{ x: number; y: number } | null>(null)
  const menu = useRef<HTMLDivElement>(null)
  const avisar = useRef(aoFechar)
  useLayoutEffect(() => {
    avisar.current = aoFechar
  })

  const fechar = useCallback(() => {
    setBotao(null)
    setLugar(null)
    avisar.current?.()
  }, [])
  useFecharFora(botao !== null && !preso, menu, fechar)

  useLayoutEffect(() => {
    if (!botao) return
    const inicio = botao.getBoundingClientRect()
    let quadro = 0
    const acompanhar = (): void => {
      const r = botao.getBoundingClientRect()
      const saiu = !botao.isConnected || Math.abs(r.left - inicio.left) > 3 || Math.abs(r.top - inicio.top) > 3
      if (saiu && !preso) return fechar()
      const novo = lugarDoMenu(r, { largura, altura: menu.current?.offsetHeight ?? 0 }, { largura: innerWidth, altura: innerHeight }, lado, vao)
      setLugar((l) => (l && l.x === novo.x && l.y === novo.y ? l : novo))
      quadro = requestAnimationFrame(acompanhar)
    }
    acompanhar()
    return () => cancelAnimationFrame(quadro)
  }, [botao, largura, lado, vao, preso, fechar])

  return {
    aberto: botao !== null,
    menu,
    estilo: { left: lugar?.x ?? 0, top: lugar?.y ?? 0, width: largura, visibility: lugar ? undefined : 'hidden' },
    abrir: setBotao,
    fechar,
  }
}
