/*
 * Popover "Mandar ao agente" (F4, T40.3), preso a barra da selecao como os outros menus dela:
 *
 *   ┌ Para: Claude 2, Codex 1          A partir de 3 blocos ┐
 *   │ ┌ O que o agente deve fazer com isto? (opcional) ┐    │
 *   │ └───────────────────────────────────────────────┘    │
 *   └                                          [Mandar ↵]  ┘
 *
 * Enter manda, Shift+Enter quebra linha, Esc fecha. Os alvos sao lidos ao abrir (o que o usuario ve e o que vai).
 * A tela manda so ids e a frase; quem decide conta e terminal e o main (T40.2).
 */
import { useReactFlow } from '@xyflow/react'
import { useEffect, useRef, useState, type JSX, type KeyboardEvent } from 'react'
import { MAIOR_PEDIDO } from '../../../../shared/blocos/contexto'
import { mensagemDe } from '../../componentes/erro'
import { alvosAgora } from '../alvos'
import { pedirAviso } from '../foco'
import type { NoLousa } from '../nos'
import { agentesDosAlvos, fraseDoEnvio, linhaBlocos, linhaPara, PEDIR_AGENTE } from './mandarAgente'

export function PopoverMandar({ ids, fechar }: { ids: string[]; fechar(): void }): JSX.Element {
  const flow = useReactFlow<NoLousa>()
  const [alvos] = useState(() => {
    const quadros = flow.getNodes().flatMap((n) => (n.type === 'quadro' ? [n.data.quadro] : []))
    return agentesDosAlvos(alvosAgora(), quadros)
  })
  const [pedido, setPedido] = useState('')
  const [enviando, setEnviando] = useState(false)
  const caixa = useRef<HTMLTextAreaElement>(null)
  useEffect(() => caixa.current?.focus(), [])

  const mandar = async (): Promise<void> => {
    if (enviando) return
    if (alvos.length === 0) {
      pedirAviso(PEDIR_AGENTE)
      return
    }
    setEnviando(true)
    try {
      const r = await window.lousa.blocos.enviar(ids, alvos.map((a) => a.id), pedido.trim() || undefined)
      pedirAviso(fraseDoEnvio(r, alvos))
      fechar()
    } catch (e) {
      pedirAviso(`Não mandei: ${mensagemDe(e)}`)
      setEnviando(false)
    }
  }

  const tecla = (e: KeyboardEvent): void => {
    // nada daqui chega a lousa: Delete/Backspace no texto nao apagam o bloco, Ctrl+Z nao desfaz a lousa
    e.stopPropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      fechar()
    } else if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void mandar()
    }
  }

  return (
    <div className="barra-menu barra-mandar nodrag nopan nowheel" role="dialog" aria-label="Mandar ao agente" onKeyDown={tecla}>
      <div className="barra-mandar-topo">
        <span className={alvos.length === 0 ? 'barra-mandar-para vazio' : 'barra-mandar-para'}>{linhaPara(alvos)}</span>
        <span className="barra-mandar-blocos">{linhaBlocos(ids.length)}</span>
      </div>
      <textarea
        ref={caixa}
        className="barra-mandar-pedido"
        rows={3}
        maxLength={MAIOR_PEDIDO}
        placeholder="O que o agente deve fazer com isto? (opcional)"
        value={pedido}
        onChange={(e) => setPedido(e.target.value)}
      />
      <div className="barra-mandar-rodape">
        <button type="button" className="barra-mandar-botao" disabled={enviando || alvos.length === 0} onClick={() => void mandar()}>
          Mandar ↵
        </button>
      </div>
    </div>
  )
}
