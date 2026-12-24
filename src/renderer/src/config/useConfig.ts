import { useCallback, useEffect, useState } from 'react'
import type { IdSecao } from './secoes'

/** Abrir os Ajustes de fora do App (o mapa e o Ctrl+K), ja na secao certa. */
const ouvintes = new Set<(secao: IdSecao) => void>()
export const pedirConfig = (secao: IdSecao): void => ouvintes.forEach((f) => f(secao))

/**
 * Abre e fecha a janela de Configuracoes (F9a). Ctrl+, abre de qualquer lugar, inclusive com o terminal em
 * foco: a tecla e pega antes do xterm (fase de captura), como o Ctrl+K da paleta.
 */
export function useConfig(): { aberta: boolean; secao: IdSecao; abrir(): void; fechar(): void } {
  const [aberta, setAberta] = useState(false)
  const [secao, setSecao] = useState<IdSecao>('aparencia')
  useEffect(() => {
    const pedido = (qual: IdSecao): void => {
      setSecao(qual)
      setAberta(true)
    }
    ouvintes.add(pedido)
    return () => void ouvintes.delete(pedido)
  }, [])
  useEffect(() => {
    const tecla = (e: KeyboardEvent): void => {
      if (!e.ctrlKey || e.shiftKey || e.altKey || e.metaKey || e.key !== ',') return
      e.preventDefault()
      e.stopPropagation()
      setAberta(true)
    }
    window.addEventListener('keydown', tecla, true)
    return () => window.removeEventListener('keydown', tecla, true)
  }, [])
  const abrir = useCallback(() => setAberta(true), [])
  const fechar = useCallback(() => {
    setAberta(false)
    setSecao('aparencia')
  }, [])
  return { aberta, secao, abrir, fechar }
}
