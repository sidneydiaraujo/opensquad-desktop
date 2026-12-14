// A viagem do ticket entre duas estacoes (Fatia 47, igual ao `pinta` do layout.js da proposta B): a posicao e o trecho
// aceso do trilho vao para a etapa nova na hora (`etapa`); a cara do ticket (cor, sigla, carimbo) so troca 0,9 s
// depois, quando ele chega (`vis`). Enquanto `vis` != `etapa` o ticket esta "andando" (levantado 3 px). Com menos
// movimento, tudo troca na hora e nada levanta nem carimba.
import { useEffect, useReducer, useRef } from 'react'
import type { IndiceEtapa } from '../../../shared/ipcKanban'
import { menosMovimento } from './useTempoKanban'

/** Bate com a transicao `--kv-mov` (0,9 s) do CSS. */
export const VIAGEM_MS = 900

export interface Viagem {
  /** A etapa que o ticket mostra (cor e sigla do canhoto). */
  vis: IndiceEtapa
  anda: boolean
  /** Alterna 0/1 a cada chegada para reiniciar a animacao do carimbo; null = ainda nao chegou a lugar nenhum. */
  par: 0 | 1 | null
}

interface Dentro {
  vis: IndiceEtapa
  par: 0 | 1 | null
}

export function useViagens(cards: { num: number; etapa: IndiceEtapa }[]): (num: number, etapa: IndiceEtapa) => Viagem {
  const dentro = useRef(new Map<number, Dentro>())
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())
  const etapas = useRef(new Map<number, IndiceEtapa>())
  const [, redesenhar] = useReducer((n: number) => n + 1, 0)

  // o que a tela mostra de um card que acabou de aparecer ja e a etapa dele (ele nasce, nao viaja)
  for (const c of cards) if (!dentro.current.has(c.num)) dentro.current.set(c.num, { vis: c.etapa, par: null })
  etapas.current = new Map(cards.map((c) => [c.num, c.etapa]))
  const assinatura = cards.map((c) => `${c.num}:${c.etapa}`).join(',')

  useEffect(() => {
    const vivos = new Set(etapas.current.keys())
    for (const num of [...dentro.current.keys()]) if (!vivos.has(num)) dentro.current.delete(num)
    for (const [num, etapa] of etapas.current) {
      const atual = dentro.current.get(num)
      if (!atual || atual.vis === etapa) continue
      if (menosMovimento()) {
        dentro.current.set(num, { vis: etapa, par: null })
        redesenhar()
      } else if (!timers.current.has(num)) {
        timers.current.set(
          num,
          setTimeout(() => {
            timers.current.delete(num)
            const agora = etapas.current.get(num)
            const antes = dentro.current.get(num)
            if (agora === undefined || !antes || antes.vis === agora) return
            dentro.current.set(num, { vis: agora, par: antes.par === 0 ? 1 : 0 })
            redesenhar()
          }, VIAGEM_MS),
        )
      }
    }
  }, [assinatura])

  useEffect(() => {
    const aberto = timers.current
    return () => {
      for (const id of aberto.values()) clearTimeout(id)
      aberto.clear()
    }
  }, [])

  return (num, etapa) => {
    if (menosMovimento()) return { vis: etapa, anda: false, par: null }
    const d = dentro.current.get(num)
    const vis = d?.vis ?? etapa
    return { vis, anda: vis !== etapa, par: d?.par ?? null }
  }
}
