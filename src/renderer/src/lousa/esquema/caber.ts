// "Encolher ate caber" (Fatia 53): a maior letra, ate a escolhida, em que o texto inteiro cabe no bloco.
import { useLayoutEffect, useState, type RefObject } from 'react'

export const MENOR_LETRA = 8

/** Busca pela metade: `cabe` responde para uma letra; se nem a menor couber, fica a menor. Puro. */
export function maiorQueCabe(maior: number, cabe: (px: number) => boolean): number {
  let [a, z] = [MENOR_LETRA, Math.max(MENOR_LETRA, Math.floor(maior))]
  while (a < z) {
    const m = Math.ceil((a + z) / 2)
    if (cabe(m)) a = m
    else z = m - 1
  }
  return a
}

const lembradas = new Map<string, number>()
const MAXIMO_LEMBRADAS = 3000

function medir(el: HTMLElement, maior: number): number {
  const { fontSize, overflowWrap } = el.style
  // palavra partida no meio nao conta como caber: antes disso a letra diminui
  el.style.overflowWrap = 'normal'
  const px = maiorQueCabe(maior, (n) => {
    el.style.fontSize = `${n}px`
    return el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1
  })
  Object.assign(el.style, { fontSize, overflowWrap })
  return px
}

/** A letra em px que o bloco usa agora, ou null se ele nao encolhe. `chave`: tudo que muda a conta (texto, caixa, fonte). */
export function useLetraQueCabe(texto: RefObject<HTMLElement | null>, ligado: boolean, maior: number, chave: string): number | null {
  const [px, setPx] = useState<number | null>(null)
  const tudo = `${maior}|${chave}`
  useLayoutEffect(() => {
    if (!ligado) return setPx(null)
    const el = texto.current
    // ainda sem tamanho na tela: a conta sairia errada e ficaria guardada
    if (!el || el.clientHeight < 4) return
    let cabe = lembradas.get(tudo)
    if (cabe === undefined) {
      if (lembradas.size > MAXIMO_LEMBRADAS) lembradas.clear()
      cabe = medir(el, maior)
      lembradas.set(tudo, cabe)
    }
    setPx(cabe)
  }, [texto, ligado, maior, tudo])
  return ligado ? px : null
}
