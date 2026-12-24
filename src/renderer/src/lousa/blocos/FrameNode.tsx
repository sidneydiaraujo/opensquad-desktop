import { useEffect, useRef, useState, type CSSProperties, type JSX } from 'react'
import type { Bloco } from '../../../../shared/blocos'
import '../../estilos/blocos.css'
import { estiloDoTituloFrame } from './alinhar'
import { useTextoSalvo } from '../useTextoSalvo'
import type { AcoesBloco } from './nosDeBlocos'
import { insistirNoFoco } from './focoInsistente'
import { eraRecemCriado, esquecerRecemCriado } from './recemCriados'

interface Props {
  bloco: Extract<Bloco, { tipo: 'frame' }>
  acoes: AcoesBloco
  /** Avisa o no quando o titulo entra ou sai de edicao: as bolinhas somem enquanto escreve. */
  aoEditar?(editando: boolean): void
}

/**
 * Frame (T39.6): moldura com o titulo FORA da caixa, em cima a esquerda. O miolo vazio nao pega clique (CSS,
 * `bloco-no-frame`): so o titulo, uma faixa de 8 px na borda e os controles de redimensionar. Assim o laco e o
 * clique dentro do frame chegam a lousa e aos blocos de dentro.
 */
export function FrameNode({ bloco, acoes, aoEditar }: Props): JSX.Element {
  const { texto, setTexto, salvarJa } = useTextoSalvo(bloco.titulo, (t) => acoes.salvarTexto(bloco.id, t))
  const [editando, setEditando] = useState(() => eraRecemCriado(bloco.id))
  useEffect(() => esquecerRecemCriado(bloco.id), [bloco.id])
  useEffect(() => aoEditar?.(editando), [editando, aoEditar])
  const campo = useRef<HTMLInputElement>(null)
  // O no nasce escondido ate o React Flow medir e a paleta (Ctrl+K) ainda esta fechando: o autoFocus nao pega.
  useEffect(() => (editando ? insistirNoFoco(() => campo.current, () => document.activeElement) : undefined), [editando])
  const parar = (): void => {
    salvarJa()
    setEditando(false)
  }
  return (
    <>
      <div className={`bloco bloco-frame cor-${bloco.cor}`}>
        <span className="bloco-frame-borda bloco-frame-cima" />
        <span className="bloco-frame-borda bloco-frame-baixo" />
        <span className="bloco-frame-borda bloco-frame-esquerda" />
        <span className="bloco-frame-borda bloco-frame-direita" />
      </div>
      <div className={`bloco-frame-titulo cor-${bloco.cor}`} style={{ ...(bloco.alinhar ? estiloDoTituloFrame(bloco.alinhar) : {}), '--escala': bloco.escala ?? 1 } as CSSProperties}>
        {editando ? (
          <input
            className="bloco-frame-campo nodrag nowheel"
            value={texto}
            maxLength={120}
            ref={campo}
            autoFocus
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setTexto(e.target.value)}
            onBlur={parar}
            onKeyDown={(e) => (e.key === 'Escape' || e.key === 'Enter') && parar()}
          />
        ) : (
          <span title="Duplo clique para renomear" onDoubleClick={() => !bloco.travado && setEditando(true)}>
            {texto || 'Frame'}
          </span>
        )}
      </div>
    </>
  )
}
