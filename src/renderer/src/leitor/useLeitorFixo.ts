// Liga o alfinete do leitor a tela (T44.3). Fixo: <html data-leitor-fixo="sim"> e `--leitor-largura` (a largura de
// verdade do leitor, medida; acompanha a alca de arrastar) fazem a lousa comecar depois dele (estilos/leitor.css e
// lousa.css). Marcado em layout effect, antes da pintura: ao trocar de arquivo o leitor remonta e a lousa nao pisca.
import { useCallback, useLayoutEffect, useState, type RefObject } from 'react'
import { gravarLeitorFixo, larguraParaCss, lerLeitorFixo } from './leitorFixo'

export function useLeitorFixo(leitor: RefObject<HTMLElement | null>): { fixo: boolean; alternar(): void } {
  const [fixo, setFixo] = useState(() => lerLeitorFixo())
  const alternar = useCallback(() => {
    setFixo(!fixo)
    gravarLeitorFixo(!fixo)
  }, [fixo])

  useLayoutEffect(() => {
    const el = leitor.current
    if (!fixo || !el) return
    const html = document.documentElement
    // na tela toda (D116) vale a largura de antes: a lousa por baixo nao anda
    const medir = (): void => {
      if (!el.classList.contains('amplo')) html.style.setProperty('--leitor-largura', larguraParaCss(el.getBoundingClientRect().width))
    }
    html.dataset.leitorFixo = 'sim'
    medir()
    const tamanho = new ResizeObserver(medir)
    tamanho.observe(el)
    return () => {
      tamanho.disconnect()
      delete html.dataset.leitorFixo
      html.style.removeProperty('--leitor-largura')
    }
  }, [fixo, leitor])

  return { fixo, alternar }
}
