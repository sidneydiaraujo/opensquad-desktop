import { useEffect, useMemo, useRef } from 'react'

/** Ate quanto tempo depois do primeiro clique o segundo ainda e "dois cliques". Curto: liberar card a card e clicar rapido. */
export const JANELA_DOIS_MS = 260

/** Separa um clique de dois. O primeiro espera a janela, para dois cliques serem uma mudanca so (e um Ctrl+Z so). */
export function criarUmOuDois(um: () => void, dois: () => void, ms = JANELA_DOIS_MS): { clicar(): void; parar(): void } {
  let relogio: ReturnType<typeof setTimeout> | null = null
  const parar = (): void => {
    if (relogio) clearTimeout(relogio)
    relogio = null
  }
  return {
    parar,
    clicar: () => {
      if (relogio) {
        parar()
        return dois()
      }
      relogio = setTimeout(() => {
        relogio = null
        um()
      }, ms)
    },
  }
}

export function useUmOuDois(um: () => void, dois: () => void): () => void {
  const acoes = useRef({ um, dois })
  useEffect(() => {
    acoes.current = { um, dois }
  })
  const u = useMemo(() => criarUmOuDois(() => acoes.current.um(), () => acoes.current.dois()), [])
  useEffect(() => u.parar, [u])
  return u.clicar
}
