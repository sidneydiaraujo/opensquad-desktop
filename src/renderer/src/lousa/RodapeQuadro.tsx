import { useRef, useState } from 'react'
import type { PerfilComConta, Quadro } from '../../../shared/model'
import { mensagemDe } from '../componentes/erro'
import { Icone } from '../componentes/Icone'
import '../estilos/quadro-rodape.css'
import { enviarMensagem } from './escrever'
import { pedirAviso } from './foco'
import { PilulasProntas } from './MensagensProntas'
import { partesDoRodape, type RespostaRapida } from './partesDoRodape'
import { useAtencao } from './useAtencao'
import { useMensagens } from './useMensagens'

interface Props {
  quadro: Quadro
  perfil: PerfilComConta | undefined
  /** Terminal encerrado: sem rodape (nao ha para quem escrever). */
  encerrado: boolean
  dormindo: boolean
  /** Escrever no agente dormindo acorda (a faixa diz "acorda quando você escrever"). */
  aoAcordar(): void
}

/** Volta o teclado para o terminal do quadro (Esc no campo, ou depois de responder). */
function focarTerminal(de: HTMLElement | null): void {
  de?.closest('[data-quadro]')?.querySelector<HTMLTextAreaElement>('.xterm-helper-textarea')?.focus()
}

/**
 * Rodape do agente (F5b, foto inicio.png): a esquerda as respostas rapidas em pilula (as mensagens prontas, ou
 * "1. Sim"/"3. Não" no pedido de permissao) e a direita o campo "Escrever para <titulo>" com o botao redondo de
 * enviar. O campo manda pelo mesmo caminho das mensagens para varios quadros (enviarMensagem: texto, pausa,
 * Enter). Enter envia, Shift+Enter quebra a linha, Esc volta para o terminal. O que aparece e de `partesDoRodape`.
 */
export function RodapeQuadro({ quadro, perfil, encerrado, dormindo, aoAcordar }: Props): React.JSX.Element | null {
  const aviso = useAtencao(quadro.id)?.aviso
  const { mensagens } = useMensagens()
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const campo = useRef<HTMLTextAreaElement>(null)
  const partes = partesDoRodape({ tipo: quadro.tipo, provedor: perfil?.provedor, encerrado, dormindo, aviso, mensagens })
  if (!partes) return null

  const vazio = texto.trim() === ''
  async function enviar(): Promise<void> {
    if (vazio || enviando) return
    if (dormindo) {
      aoAcordar()
      pedirAviso(`${quadro.titulo} está acordando: mande de novo em alguns segundos.`)
      return
    }
    setEnviando(true)
    try {
      if (await enviarMensagem(quadro.id, texto)) setTexto('')
    } catch (e) {
      pedirAviso(`Não enviei para ${quadro.titulo}: ${mensagemDe(e)}`)
    } finally {
      setEnviando(false)
    }
  }
  // a resposta e a tecla do menu do agente, sem Enter: apertar o numero ja escolhe
  const responder = (r: RespostaRapida): void => {
    window.lousa.terminais.escrever(quadro.id, r.teclas).catch((e: unknown) => pedirAviso(`Não respondi: ${mensagemDe(e)}`))
    focarTerminal(campo.current)
  }
  const escolher = (m: string): void => {
    setTexto(m)
    campo.current?.focus()
  }

  return (
    <footer className="rodape-quadro nodrag nowheel">
      {partes.respostas.map((r) => (
        <button key={r.teclas} className="rodape-pilula" onClick={() => responder(r)}>
          {r.rotulo}
        </button>
      ))}
      <PilulasProntas mensagens={partes.prontas} aoEscolher={escolher} />
      <div className="rodape-escrever">
        <textarea
          ref={campo}
          rows={1}
          value={texto}
          aria-label={`Escrever para ${quadro.titulo}`}
          placeholder={`Escrever para ${quadro.titulo}`}
          onChange={(e) => {
            setTexto(e.target.value)
            if (dormindo) aoAcordar()
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              focarTerminal(e.currentTarget)
              return
            }
            if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
            e.preventDefault()
            void enviar()
          }}
        />
        <button className="rodape-enviar" aria-label={`Enviar para ${quadro.titulo}`} disabled={vazio || enviando} onClick={() => void enviar()}>
          <Icone nome="sobe" tamanho={14} />
        </button>
      </div>
    </footer>
  )
}
