import { useEffect, useRef, useState } from 'react'
import { Icone } from '../componentes/Icone'

interface Props {
  rotulo: string
  aoFechar(): void
  /** O que a pergunta diz que vai acontecer (o quadro de site nao tem terminal). */
  detalhe?: string
}

/** Quanto tempo segurar o x para fechar (o anel enche nesse tempo; prototipo: 700 ms). */
export const SEGURAR_PARA_FECHAR_MS = 700

/**
 * Fechar encerra o terminal e a conversa some da lousa; um clique errado no cabecalho fazia isso sem aviso.
 * Com o mouse (F5b): segurar o x ~0,7 s fecha (o anel vermelho enche), soltar antes cancela; a dica diz como.
 * Pelo teclado (Enter ou espaco no botao focado), a pergunta de antes: "Tem certeza?". Sem window.confirm: no
 * Electron, depois dele o teclado nao volta para o terminal. Esc cancela a pergunta.
 */
export function BotaoFechar({ rotulo, aoFechar, detalhe = 'O terminal deste quadro será encerrado.' }: Props): React.JSX.Element {
  const [perguntando, setPerguntando] = useState(false)
  const [segurando, setSegurando] = useState(false)
  const [dica, setDica] = useState(false)
  const relogio = useRef<number | null>(null)

  const soltar = (): void => {
    if (relogio.current !== null) window.clearTimeout(relogio.current)
    relogio.current = null
    setSegurando(false)
  }
  // desmontou segurando (o quadro saiu por outro caminho): nada de fechar depois
  useEffect(
    () => () => {
      if (relogio.current !== null) window.clearTimeout(relogio.current)
    },
    [],
  )
  useEffect(() => {
    if (!perguntando) return
    const tecla = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setPerguntando(false)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [perguntando])

  const classe = `botao-fechar botao-acao botao-acao-fechar nodrag${segurando ? ' fechar-segurando' : ''}`
  return (
    <span className="fechar-caixa">
      <button
        className={classe}
        aria-label={`Fechar ${rotulo}`}
        aria-description="Segure para fechar. Pelo teclado, Enter pergunta antes."
        aria-expanded={perguntando}
        onPointerEnter={() => setDica(true)}
        onPointerLeave={() => {
          soltar()
          setDica(false)
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          setPerguntando(false)
          setSegurando(true)
          relogio.current = window.setTimeout(() => {
            relogio.current = null
            setSegurando(false)
            aoFechar()
          }, SEGURAR_PARA_FECHAR_MS)
        }}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        // clique do mouse (detail > 0) e o segurar; Enter/espaco (detail 0) pergunta, como antes
        onClick={(e) => {
          if (e.detail === 0) setPerguntando((p) => !p)
        }}
      >
        <Icone nome="x" tamanho={16} />
        <svg className="fechar-anel" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" />
        </svg>
      </button>
      {dica && !perguntando && (
        <span className="fechar-dica" role="tooltip">
          Segure para fechar · solte para cancelar
        </span>
      )}
      {perguntando && (
        <span className="fechar-pergunta nodrag" role="dialog" aria-label="Fechar o quadro">
          <span>Tem certeza que deseja fechar?</span>
          <small className="apagado">{detalhe}</small>
          <span className="fechar-botoes">
            <button className="botao-pequeno botao-perigo" onClick={aoFechar}>
              Fechar
            </button>
            <button className="botao-pequeno" autoFocus onClick={() => setPerguntando(false)}>
              Cancelar
            </button>
          </span>
        </span>
      )}
    </span>
  )
}
