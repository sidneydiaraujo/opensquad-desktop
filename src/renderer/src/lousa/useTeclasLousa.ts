import { useEffect, useRef } from 'react'
import { acaoDaTecla, alvoDoFoco, teclaDaLousa, type AcaoTecla } from './teclasLousa'

export type AcoesTeclas = Partial<Record<Exclude<AcaoTecla, null>, () => void>>

/** Um unico keydown na janela para as teclas da lousa (T38.3): so age quando a tecla e da lousa e ha acao para ela. */
export function useTeclasLousa(acoes: AcoesTeclas): void {
  const atuais = useRef(acoes)
  useEffect(() => {
    atuais.current = acoes
  })
  useEffect(() => {
    const tecla = (e: KeyboardEvent): void => {
      if (e.defaultPrevented) return
      const acao = acaoDaTecla(e)
      const fazer = acao ? atuais.current[acao] : undefined
      if (!fazer || !teclaDaLousa(alvoDoFoco(document))) return
      e.preventDefault()
      fazer()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])
}
