// Mandar prompt pelo celular (A33, D71): ligado, o agente abre com o Remote Control do Claude e
// aparece no app do Claude (aba Code) ou em claude.ai/code, com o nome "pasta · agente". A escolha
// fica no quadro e vai na linha de comando: o main reabre o agente na mesma conversa quando ele parar.
import { useState } from 'react'
import type { Quadro, QuandoAjusta } from '../../../shared/model'
import { mensagemDe } from '../componentes/erro'
import { Icone } from '../componentes/Icone'

const AVISO: Record<QuandoAjusta, string> = {
  agora: 'O agente reabriu na mesma conversa, já com a mudança.',
  aoVivo: 'Mudança aplicada.',
  quandoParar: 'Vale quando o agente parar: ele reabre na mesma conversa.',
  naAbertura: 'Vale na próxima abertura do agente.',
}

export function CelularDoQuadro(p: {
  quadro: Quadro
  aoLigar(quadroId: string, ligado: boolean): Promise<QuandoAjusta>
}): React.JSX.Element {
  const ligado = p.quadro.celular === true
  const [aviso, setAviso] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)

  const alternar = (): void => {
    if (ocupado) return
    setOcupado(true)
    p.aoLigar(p.quadro.id, !ligado)
      .then((quando) => setAviso(AVISO[quando]))
      .catch((e: unknown) => setAviso(mensagemDe(e)))
      .finally(() => setOcupado(false))
  }

  const dica = ligado
    ? 'Celular ligado: abra o app do Claude (aba Code) ou claude.ai/code e escolha este agente para mandar prompts. Clique para desligar.'
    : 'Ligar o celular: o agente aparece no app do Claude (aba Code) e em claude.ai/code, e dá para mandar prompts de lá. Ele continua rodando aqui.'
  return (
    <button
      className={`quadro-celular nodrag${ligado ? ' quadro-celular-ligado' : ''}`}
      aria-label="Celular do quadro"
      aria-pressed={ligado}
      disabled={ocupado}
      title={[dica, aviso].filter(Boolean).join('\n')}
      onClick={alternar}
    >
      <Icone nome="cel" tamanho={16} />
    </button>
  )
}
