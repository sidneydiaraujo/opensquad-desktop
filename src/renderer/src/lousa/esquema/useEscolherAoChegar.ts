import { useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from 'react'
import type { NoLousa } from '../nos'

/** O que acabou de ser criado (colar, duplicar, Tab, lista) fica escolhido quando chega do main. */
export function useEscolherAoChegar(nos: NoLousa[], setNos: Dispatch<SetStateAction<NoLousa[]>>): (ids: string[]) => void {
  const espera = useRef<Set<string> | null>(null)
  useEffect(() => {
    const ids = espera.current
    if (!ids || !nos.some((n) => ids.has(n.id))) return
    espera.current = null
    setNos((atuais) => atuais.map((n) => (ids.has(n.id) === !!n.selected ? n : { ...n, selected: ids.has(n.id) })))
  }, [nos, setNos])
  return useCallback((ids) => void (espera.current = new Set(ids)), [])
}
