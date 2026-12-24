// A direcao da ultima vez que se organizou e o "Manter organizado" (Fatia 53): valem entre sessoes.
import { useSyncExternalStore } from 'react'
import { DIRECOES, type Direcao } from '../../../../shared/blocos/organizar'
import { gravarPreferencia, lerPreferencia } from '../../preferencias/loja'
import type { JeitoDoEsquema } from './teclado'

const CHAVE = 'lousa.esquema'
const ouvintes = new Set<() => void>()
let lido: { texto: string | null; jeito: JeitoDoEsquema } | null = null

/** Valor estragado ou de outra versao vale o padrao: para a direita, sem manter. */
export function jeitoDoTexto(texto: string | null): JeitoDoEsquema {
  try {
    const cru = JSON.parse(texto ?? '{}') as { direcao?: unknown; manter?: unknown } | null
    const direcao = DIRECOES.find((d) => d === cru?.direcao) ?? ('direita' satisfies Direcao)
    return { direcao, manter: cru?.manter === true }
  } catch {
    return { direcao: 'direita', manter: false }
  }
}

export function jeitoAtual(): JeitoDoEsquema {
  const texto = lerPreferencia(CHAVE)
  if (!lido || lido.texto !== texto) lido = { texto, jeito: jeitoDoTexto(texto) }
  return lido.jeito
}

export function mudarJeito(muda: Partial<JeitoDoEsquema>): void {
  gravarPreferencia(CHAVE, JSON.stringify({ ...jeitoAtual(), ...muda }))
  ouvintes.forEach((f) => f())
}

const assinar = (f: () => void): (() => void) => {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}
export const useJeito = (): JeitoDoEsquema => useSyncExternalStore(assinar, jeitoAtual)
