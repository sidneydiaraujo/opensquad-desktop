// A barra da esquerda fica sempre a mostra ou se recolhe sozinha numa setinha (D113). De fabrica: fixa.
import { useSyncExternalStore } from 'react'
import { gravarPreferencia, lerPreferencia } from '../preferencias/loja'

const CHAVE = 'lousa.barra'
export type JeitoDaBarra = 'fixa' | 'recolhe'

/** Qualquer coisa que nao seja 'recolhe' (nada, texto estragado) vale fixa. */
export const jeitoDaBarra = (): JeitoDaBarra => (lerPreferencia(CHAVE) === 'recolhe' ? 'recolhe' : 'fixa')

const ouvintes = new Set<() => void>()
export function escolherJeitoDaBarra(jeito: JeitoDaBarra): void {
  gravarPreferencia(CHAVE, jeito)
  ouvintes.forEach((f) => f())
}

const assinar = (f: () => void): (() => void) => {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}
export const useJeitoDaBarra = (): JeitoDaBarra => useSyncExternalStore(assinar, jeitoDaBarra)

/** Puro: recolhida agora? So no jeito 'recolhe', sem o mouse ou o teclado nela e sem nada dela aberto. */
export const barraRecolhida = (jeito: JeitoDaBarra, perto: boolean, emUso: boolean): boolean => jeito === 'recolhe' && !perto && !emUso
