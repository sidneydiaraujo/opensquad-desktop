import { useEffect, useRef, useState } from 'react'

const ESPERA_SALVAR_MS = 500

/** Guarda o texto 500 ms depois da ultima tecla, e na hora ao sair da edicao (texto do bloco). */
export function useTextoSalvo(inicial: string, salvar: (texto: string) => void) {
  const [texto, setTexto] = useState(inicial)
  const salvo = useRef(inicial)
  // a funcao muda a cada desenho do no; o relogio so reinicia quando o TEXTO muda
  const salvarAtual = useRef(salvar)
  useEffect(() => {
    salvarAtual.current = salvar
  }, [salvar])
  useEffect(() => {
    if (texto === salvo.current) return
    const relogio = window.setTimeout(() => {
      salvo.current = texto
      salvarAtual.current(texto)
    }, ESPERA_SALVAR_MS)
    return () => window.clearTimeout(relogio)
  }, [texto])
  const salvarJa = (): void => {
    if (texto === salvo.current) return
    salvo.current = texto
    salvarAtual.current(texto)
  }
  return { texto, setTexto, salvarJa }
}
