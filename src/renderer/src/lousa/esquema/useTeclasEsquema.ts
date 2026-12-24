import { useEffect, useRef } from 'react'
import { alvoDoFoco, teclaDaLousa } from '../teclasLousa'
import { useTeclasLousa } from '../useTeclasLousa'
import { janela } from './janelas'
import type { AcoesEsquema } from './useEsquema'
import type { Rumo } from './teclado'

const RUMOS: ReadonlySet<string> = new Set<Rumo>(['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'])

const BOTAO = 'button, a, summary, [role="toolbar"], [role="menu"], [role="tab"], [role="treeitem"]'

/**
 * Com o foco num botao, Tab e Enter sao dele (andar e apertar), nunca da lousa. Excecao: o botao da barra do bloco que
 * ficou com o foco por causa do mouse; quem trocou a cor e aperta Tab quer o proximo bloco.
 */
export function focoNumBotao(el: Pick<Element, 'closest'> | null, porMouse: boolean): boolean {
  if (!el?.closest(BOTAO)) return false
  return !porMouse || !el.closest('.barra-selecao') || !!el.closest('.barra-menu')
}

/** As teclas da Fatia 53: as com nome (teclasLousa.ts) e as de desenhar pelo teclado. */
export function useAtalhosDoEsquema(a: AcoesEsquema): void {
  useTeclasLousa({
    escolherTudo: a.escolherTudo,
    negrito: a.negrito,
    agrupar: a.agrupar,
    desagrupar: a.desagrupar,
    travar: a.travar,
    copiarVisual: a.copiarVisual,
    colarVisual: a.colarVisual,
    procurar: () => janela.por({ qual: 'buscar' }),
    ajuda: () => janela.por({ qual: 'atalhos' }),
  })
  useTeclasEsquema(a)
}

/**
 * Tab, Enter e Ctrl+seta com um bloco escolhido (Fatia 53). Na descida (capture): o React Flow tambem ouve essas teclas no
 * proprio no, e o Ctrl+seta dele empurraria o bloco em vez de andar.
 */
function useTeclasEsquema(acoes: AcoesEsquema): void {
  const atual = useRef(acoes)
  useEffect(() => {
    atual.current = acoes
  })
  useEffect(() => {
    let porMouse = false
    const apertou = (e: PointerEvent): void => {
      porMouse = true
      // o arrasto do React Flow segura o foco: sem isto ele ficaria no botao usado antes
      const [foco, alvo] = [document.activeElement, e.target as Element | null]
      if (foco instanceof HTMLElement && foco.closest(BOTAO) && alvo?.closest('.react-flow__node, .react-flow__pane') && !alvo.closest(BOTAO)) foco.blur()
    }
    const tecla = (e: KeyboardEvent): void => {
      if (e.key === 'Tab' && e.shiftKey) porMouse = false
      const ctrl = e.ctrlKey || e.metaKey
      const andar = ctrl && !e.shiftKey && !e.altKey && RUMOS.has(e.key)
      const criar = !ctrl && !e.shiftKey && !e.altKey && (e.key === 'Tab' || e.key === 'Enter')
      if ((!andar && !criar) || !teclaDaLousa(alvoDoFoco(document)) || focoNumBotao(document.activeElement, porMouse)) return
      const id = atual.current.unico()
      if (!id) return
      e.preventDefault()
      e.stopPropagation()
      if (andar) atual.current.andar(e.key as Rumo)
      else if (e.key === 'Tab') atual.current.filho(id)
      else atual.current.irmao(id)
    }
    window.addEventListener('pointerdown', apertou, true)
    window.addEventListener('keydown', tecla, true)
    return () => {
      window.removeEventListener('pointerdown', apertou, true)
      window.removeEventListener('keydown', tecla, true)
    }
  }, [])
}
