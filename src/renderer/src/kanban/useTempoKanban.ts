// Relogio e montagem da etiqueta (Fatia 47): o cronometro dos tickets so anda com a etiqueta aberta, e o fechar
// deixa a etiqueta montada por um instante para a saida (0,35 s) aparecer antes de ela sair da arvore.
import { useEffect, useState } from 'react'

const SAIDA_MS = 400

/** Redesenha a cada segundo enquanto `ligado`; quem usa le `Date.now()` na hora de desenhar. */
export function useRelogio(ligado: boolean): void {
  const [, setN] = useState(0)
  useEffect(() => {
    if (!ligado) return
    const id = setInterval(() => setN((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [ligado])
}

/** `montada` = aberta ou ainda saindo; `saindo` = ja fechada, so esperando o fim da animacao. */
export function useMontada(aberta: boolean): { montada: boolean; saindo: boolean } {
  const [resto, setResto] = useState(aberta)
  if (aberta && !resto) setResto(true)
  useEffect(() => {
    if (aberta || !resto) return
    const id = setTimeout(() => setResto(false), SAIDA_MS)
    return () => clearTimeout(id)
  }, [aberta, resto])
  return { montada: aberta || resto, saindo: !aberta }
}

/** Preferencia do sistema por menos movimento: o ticket troca de cara na hora, sem levantar nem carimbar. */
export function menosMovimento(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
}
