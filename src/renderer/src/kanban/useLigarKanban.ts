// Ligar e desligar o kanban do agente, agora pelo interruptor da etiqueta (A24, D58; Fatia 47, D97). A escolha fica
// no quadro; a regra vai na linha de comando do Claude, entao o main reabre o agente na mesma conversa quando ele
// parar (como a troca de modelo, D49). Ligado num projeto sem kanban, o KANBAN.md nasce na reabertura.
import { useState } from 'react'
import type { QuandoAjusta } from '../../../shared/model'
import { mensagemDe } from '../componentes/erro'

const AVISO: Record<QuandoAjusta, string> = {
  agora: 'O agente reabriu na mesma conversa, já com a mudança.',
  // o kanban sempre reabre; so o esforco troca ao vivo (D70)
  aoVivo: 'Mudança aplicada.',
  quandoParar: 'Vale quando o agente parar: ele reabre na mesma conversa.',
  naAbertura: 'Vale na próxima abertura do agente.',
}

export function useLigarKanban(
  quadroId: string,
  aoLigar: (quadroId: string, ligado: boolean) => Promise<QuandoAjusta>,
  aposLigar: () => void,
): { ocupado: boolean; aviso: string | null; ligar(ligado: boolean): void } {
  const [aviso, setAviso] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const ligar = (ligado: boolean): void => {
    if (ocupado) return
    setOcupado(true)
    aoLigar(quadroId, ligado)
      .then((quando) => {
        setAviso(AVISO[quando])
        aposLigar()
      })
      .catch((e: unknown) => setAviso(mensagemDe(e)))
      .finally(() => setOcupado(false))
  }
  return { ocupado, aviso, ligar }
}
