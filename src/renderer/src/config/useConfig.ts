import { useCallback, useEffect, useState } from 'react'

/**
 * Abre e fecha a janela de Configuracoes (F9a). Ctrl+, abre de qualquer lugar, inclusive com o terminal em
 * foco: a tecla e pega antes do xterm (fase de captura), como o Ctrl+K da paleta.
 */
export function useConfig(): { aberta: boolean; abrir(): void; fechar(): void } {
  const [aberta, setAberta] = useState(false)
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
  const fechar = useCallback(() => setAberta(false), [])
  return { aberta, abrir, fechar }
}
