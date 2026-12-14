// Os tickets da etiqueta num instante (Fatia 47): monta `DadosKanban` do painel e agenda um redesenho exato para
// quando um concluido deixa o lugar (3 s depois de concluir) e quando termina de voar para a pilha, sem esperar o
// proximo segundo do relogio. Tambem diz quando a pilha "bate" (um ticket acabou de pousar).
import { useEffect, useReducer, useRef, useState } from 'react'
import type { PainelKanban } from '../../../shared/ipcKanban'
import { anotarVistos, fimPercebido, montarDados, type DadosKanban } from './dados'
import { FEITO_MS, VOO_MS, type AlertaKanban, type Escopo, type Modo } from './modelo'

const VAZIO: PainelKanban = { chave: null, ligado: false, terminais: [], ativos: [], concluidos: [] }
/** Quanto o ticket leva para chegar na pilha antes dela bater (a viagem de 0,9 s menos um respiro). */
const POUSO_MS = 850
const BATIDA_MS = 600

export function useDadosKanban(painel: PainelKanban | null, escopo: Escopo, modo: Modo, alertas: AlertaKanban[]): {
  dados: DadosKanban
  pilhaBate: boolean
} {
  const [, redesenhar] = useReducer((n: number) => n + 1, 0)
  const vistos = useRef(new Map<number, number>())
  const agora = Date.now()
  anotarVistos(painel?.concluidos ?? [], vistos.current, agora)
  const dados = montarDados(painel ?? VAZIO, { escopo, modo, alertas, agora, vistos: vistos.current })

  useEffect(() => {
    if (!painel) return
    const hoje = Date.now()
    const prazos = painel.concluidos
      .flatMap((c) => {
        const fim = fimPercebido(c, vistos.current)
        return fim === undefined ? [] : [fim + FEITO_MS, fim + FEITO_MS + VOO_MS]
      })
      .filter((t) => t > hoje)
    const ids = prazos.map((t) => setTimeout(redesenhar, t - hoje + 30))
    return () => ids.forEach(clearTimeout)
  }, [painel])

  // a pilha bate quando entra mais um ticket na fase de voo
  const voando = dados.tickets.filter((t) => t.fase === 'pilha').length
  const anterior = useRef(voando)
  const [pilhaBate, setPilhaBate] = useState(false)
  useEffect(() => {
    const subiu = voando > anterior.current
    anterior.current = voando
    if (!subiu) return
    let fim: ReturnType<typeof setTimeout> | undefined
    const inicio = setTimeout(() => {
      setPilhaBate(true)
      fim = setTimeout(() => setPilhaBate(false), BATIDA_MS)
    }, POUSO_MS)
    return () => {
      clearTimeout(inicio)
      clearTimeout(fim)
      setPilhaBate(false)
    }
  }, [voando])
  return { dados, pilhaBate }
}
