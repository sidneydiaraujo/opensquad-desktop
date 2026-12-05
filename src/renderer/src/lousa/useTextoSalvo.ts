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
  const relogio = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (texto === salvo.current) return
    relogio.current = window.setTimeout(() => {
      // o salvarJa pode ter guardado este mesmo texto: guardar de novo iria com o revBase velho (aviso falso)
      if (texto === salvo.current) return
      salvo.current = texto
      salvarAtual.current(texto)
    }, ESPERA_SALVAR_MS)
    return () => window.clearTimeout(relogio.current)
  }, [texto])
  const salvarJa = (): void => {
    window.clearTimeout(relogio.current)
    if (texto === salvo.current) return
    salvo.current = texto
    salvarAtual.current(texto)
  }
  return { texto, setTexto, salvarJa }
}
