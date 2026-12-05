import { useEffect, useState } from 'react'

/** Resolve quando as fontes carregam ou quando o limite passa, o que vier antes (T38.8). Nunca rejeita. */
export function esperarFontes(fontes: { ready: Promise<unknown> } | undefined, limiteMs: number): Promise<void> {
  return new Promise((resolver) => {
    const tempo = setTimeout(resolver, limiteMs)
    const pronto = (): void => {
      clearTimeout(tempo)
      resolver()
    }
    if (!fontes) return pronto()
    fontes.ready.then(pronto, pronto)
  })
}

/** Falso ate as fontes embutidas carregarem (ou 1 s): o texto dos blocos nao pula de tamanho ao abrir. */
export function useFontesProntas(limiteMs = 1000): boolean {
  const [prontas, setProntas] = useState(false)
  useEffect(() => {
    let vivo = true
    void esperarFontes(typeof document === 'undefined' ? undefined : document.fonts, limiteMs).then(() => {
      if (vivo) setProntas(true)
    })
    return () => {
      vivo = false
    }
  }, [limiteMs])
  return prontas
}
