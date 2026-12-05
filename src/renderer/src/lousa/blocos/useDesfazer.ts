import { useCallback, useRef } from 'react'
import type { Op } from '../../../../shared/blocos/ops'
import type { RespostaAplicar } from '../../../../shared/ipcBlocos'
import { aposDesfazer, aposRefazer, paraDesfazer, paraRefazer, PILHA_VAZIA, registrar, type Pilha } from './pilha'

export interface OpcoesEnviar {
  /** Entra na pilha de desfazer (padrao: sim). */
  registrar?: boolean
  /** Junta salvamentos seguidos do mesmo texto num passo so. */
  chave?: string
}

export type Enviar = (ops: Op[], opcoes?: OpcoesEnviar) => Promise<RespostaAplicar | null>

const AVISO_RECUSA = 'Parte não pôde ser desfeita: o bloco mudou depois'

/** Desfazer e refazer dos blocos (T38.3): a pilha mora num ref; o main e quem aplica e diz o que volta. */
export function useDesfazer(
  enviarCru: (ops: Op[]) => Promise<RespostaAplicar | null>,
  avisar: (texto: string) => void,
): { enviar: Enviar; desfazer(): void; refazer(): void } {
  const pilha = useRef<Pilha>(PILHA_VAZIA)

  const enviar = useCallback<Enviar>(
    async (ops, opcoes = {}) => {
      const r = await enviarCru(ops)
      if (r && opcoes.registrar !== false && r.inversas.length > 0) {
        pilha.current = registrar(pilha.current, { fazer: ops, desfazer: r.inversas, chave: opcoes.chave }, Date.now())
      }
      return r
    },
    [enviarCru],
  )

  const desfazer = useCallback(() => {
    const t = paraDesfazer(pilha.current)
    if (!t) return
    pilha.current = t.pilha
    void enviarCru(t.passo.desfazer).then((r) => {
      if (!r) return
      if (r.recusadas.length > 0) avisar(AVISO_RECUSA)
      pilha.current = aposDesfazer(pilha.current, t.passo, r.inversas)
    })
  }, [enviarCru, avisar])

  const refazer = useCallback(() => {
    const t = paraRefazer(pilha.current)
    if (!t) return
    pilha.current = t.pilha
    void enviarCru(t.passo.fazer).then((r) => {
      if (!r) return
      if (r.recusadas.length > 0) avisar(AVISO_RECUSA)
      pilha.current = aposRefazer(pilha.current, t.passo, r.inversas)
    })
  }, [enviarCru, avisar])

  return { enviar, desfazer, refazer }
}
