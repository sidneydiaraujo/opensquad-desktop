import { useEffect, useState } from 'react'
import '../estilos/envio.css'
import { montarEnvio } from '../../../shared/digitar'
import { Icone } from '../componentes/Icone'
import { escreverParaOs, quadrosPorExtenso, rotuloDaSelecao } from './envio'
import { enviarMensagem } from './escrever'
import { MensagensProntas } from './MensagensProntas'

interface Props {
  /** Quadros selecionados na lousa (Ctrl+clique no cabecalho ou Shift+arrastar no vazio). */
  quadroIds: string[]
  /** O × (ou Esc no campo): desmarca todos e a barra some. */
  aoDesmarcar(): void
}

/**
 * Com dois quadros ou mais selecionados, uma barra flutuante no pe da lousa manda a mesma mensagem para todos
 * (T13.1, D21; desenho F6a, foto varios.png): "2 quadros selecionados", o campo "Escrever para os 2" com o botao
 * redondo de enviar, o ★ das mensagens prontas e o × que desmarca. Enter envia; Shift+Enter quebra a linha.
 */
export function BarraEnvio({ quadroIds, aoDesmarcar }: Props): React.JSX.Element | null {
  const [texto, setTexto] = useState('')
  const [aviso, setAviso] = useState<string | null>(null)

  useEffect(() => {
    if (!aviso) return
    const t = window.setTimeout(() => setAviso(null), 4000)
    return () => window.clearTimeout(t)
  }, [aviso])

  if (quadroIds.length < 2) return null
  const n = quadroIds.length
  const vazio = texto.trim() === ''

  async function enviar(): Promise<void> {
    if (!montarEnvio(texto)) return
    const alvos = [...quadroIds]
    const resultados = await Promise.allSettled(alvos.map((id) => enviarMensagem(id, texto)))
    const falhas = resultados.filter((r) => r.status === 'rejected').length
    setTexto('')
    setAviso(
      falhas === 0
        ? `Enviado para ${quadrosPorExtenso(alvos.length)}`
        : `Enviado para ${alvos.length - falhas} de ${alvos.length} (${quadrosPorExtenso(falhas)} sem terminal aberto)`,
    )
  }

  return (
    <div className="barra-envio nodrag nowheel" data-sobre-lousa role="form" aria-label="Mensagem para vários quadros">
      <span className="barra-envio-rotulo">{rotuloDaSelecao(n)}</span>
      <div className="barra-envio-escrever">
        <textarea
          rows={1}
          value={texto}
          aria-label={escreverParaOs(n)}
          placeholder={escreverParaOs(n)}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              aoDesmarcar()
              return
            }
            if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
            e.preventDefault()
            void enviar()
          }}
        />
        <button className="barra-envio-enviar" aria-label={`Enviar para ${quadrosPorExtenso(n)}`} disabled={vazio} onClick={() => void enviar()}>
          <Icone nome="sobe" tamanho={14} />
        </button>
      </div>
      <MensagensProntas texto={texto} aoEscolher={setTexto} />
      <button className="barra-envio-desmarcar" aria-label="Desmarcar todos" title="Desmarcar todos" onClick={aoDesmarcar}>
        <Icone nome="x" tamanho={16} />
      </button>
      {aviso && <span className="barra-envio-aviso">{aviso}</span>}
    </div>
  )
}
