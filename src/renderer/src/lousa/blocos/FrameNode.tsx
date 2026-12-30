import { useEffect, useRef, useState, type CSSProperties, type JSX } from 'react'
import { tituloDoFrame, type Bloco } from '../../../../shared/blocos'
import { PX_CONTORNO, contornoDoBloco } from '../../../../shared/blocos/contorno'
import '../../estilos/blocos.css'
import { estiloDoTituloFrame } from './alinhar'
import { useTextoSalvo } from '../useTextoSalvo'
import type { AcoesBloco } from './nosDeBlocos'
import { useCliqueEdita } from './cliqueEdita'
import { insistirNoFoco } from './focoInsistente'
import { eraRecemCriado, esquecerRecemCriado } from './recemCriados'

interface Props {
  bloco: Extract<Bloco, { tipo: 'frame' }>
  acoes: AcoesBloco
  selecionado: boolean
  /** Avisa o no quando o titulo entra ou sai de edicao: as bolinhas somem enquanto escreve. */
  aoEditar?(editando: boolean): void
}

const RISCO = { cheio: 'solid', tracejado: 'dashed', pontilhado: 'dotted' } as const

function estiloDaMoldura(b: Props['bloco']): CSSProperties {
  const c = contornoDoBloco(b)!
  return { borderStyle: RISCO[c.traco], borderWidth: PX_CONTORNO[c.espessura] }
}

/**
 * Frame (T39.6): moldura com o titulo FORA da caixa, em cima a esquerda. O miolo vazio nao pega clique (CSS,
 * `bloco-no-frame`): so o titulo, uma faixa de 8 px na borda e os controles de redimensionar. Assim o laco e o
 * clique dentro do frame chegam a lousa e aos blocos de dentro. Sem titulo escrito, nada aparece: so com o frame
 * escolhido (ou o mouse na borda) surge o convite para escrever um (Fatia 55).
 */
export function FrameNode({ bloco, acoes, selecionado, aoEditar }: Props): JSX.Element {
  const { texto, setTexto, salvarJa } = useTextoSalvo(tituloDoFrame(bloco), (t) => acoes.salvarTexto(bloco.id, t))
  const [editando, setEditando] = useState(() => eraRecemCriado(bloco.id))
  useEffect(() => esquecerRecemCriado(bloco.id), [bloco.id])
  useEffect(() => aoEditar?.(editando), [editando, aoEditar])
  const campo = useRef<HTMLInputElement>(null)
  // O no nasce escondido ate o React Flow medir e a paleta (Ctrl+K) ainda esta fechando: o autoFocus nao pega.
  useEffect(() => (editando ? insistirNoFoco(() => campo.current, () => document.activeElement) : undefined), [editando])
  // ao abrir pelo clique, o onFocus do autoFocus nao selecionava: escrever trocava so o fim
  useEffect(() => {
    if (editando) campo.current?.select()
  }, [editando])
  const parar = (): void => {
    salvarJa()
    setEditando(false)
  }
  const escrever = (): void => {
    if (!bloco.travado) setEditando(true)
  }
  const clique = useCliqueEdita(selecionado, escrever)
  const titulo = texto.trim()
  return (
    <>
      <div className={`bloco bloco-frame cor-${bloco.cor}`} style={estiloDaMoldura(bloco)}>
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
            placeholder="Título do frame"
            aria-label="Título do frame"
            onKeyDown={(e) => (e.key === 'Escape' || e.key === 'Enter') && parar()}
          />
        ) : (
          <span className={titulo ? undefined : 'bloco-frame-convite'} title={titulo ? 'Clique de novo para renomear' : undefined} onDoubleClick={escrever} {...clique}>
            {titulo || (bloco.travado ? '' : 'Dar um título')}
          </span>
        )}
      </div>
    </>
  )
}
