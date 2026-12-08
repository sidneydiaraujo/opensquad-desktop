import { NodeResizer, type NodeProps } from '@xyflow/react'
import { memo, useEffect, useMemo, useRef, useState, type JSX } from 'react'
import { fonteDoBloco, type Bloco } from '../../../../shared/blocos'
import '../../estilos/blocos.css'
import '../../estilos/alca-bloco.css'
import '../../estilos/fontes.css'
import { renderizarMarkdown } from '../../leitor/markdown'
import { useTextoSalvo } from '../useTextoSalvo'
import { BlocoForma } from './BlocoForma'
import type { AcoesBloco, BlocoNo } from './nosDeBlocos'
import { BolinhasBloco } from './BolinhasBloco'
import { useCliqueEdita, useEdicaoSegueONo, type EstadoNo } from './cliqueEdita'
import { MINIMO_BLOCO } from './desenhar'
import { FrameNode } from './FrameNode'
import { insistirNoFoco } from './focoInsistente'
import { eraRecemCriado, esquecerRecemCriado } from './recemCriados'
import { PontaCentro } from './PontaCentro'

interface PropsConteudo<B extends Bloco> {
  bloco: B
  acoes: AcoesBloco
  selecionado: boolean
  arrastando: boolean
  largura: number
  altura: number
  /** So o frame usa: titulo entrou ou saiu de edicao (as bolinhas somem enquanto escreve). */
  aoEditar?(editando: boolean): void
}

/** Classe da fonte do bloco (a gravada ou a padrao do tipo); frame nao tem. */
const classeFonte = (b: Bloco): string => {
  const f = fonteDoBloco(b)
  return f ? ` fonte-${f}` : ''
}

/** Texto do bloco: duplo clique (ou clique no bloco ja selecionado) escreve; sai do campo (ou Esc) e guarda. Bloco novo e vazio ja abre escrevendo. */
function useCampo(bloco: Bloco, acoes: AcoesBloco, texto: string) {
  const { texto: atual, setTexto, salvarJa } = useTextoSalvo(texto, (t) => acoes.salvarTexto(bloco.id, t))
  const [editando, setEditando] = useState(texto === '')
  const parar = (): void => {
    salvarJa()
    setEditando(false)
  }
  return { id: bloco.id, atual, setTexto, editando, setEditando, parar }
}

function Campo(p: { c: ReturnType<typeof useCampo>; placeholder: string; classe: string; no: EstadoNo }): JSX.Element {
  const { c } = p
  const campo = useRef<HTMLTextAreaElement>(null)
  const clique = useCliqueEdita(p.no.selecionado, () => c.setEditando(true))
  useEdicaoSegueONo(p.no, c.editando, c.parar, () => campo.current)
  // O sticky que nasce de um conector solto no vazio nasce escondido (o React Flow ainda nao mediu): o autoFocus
  // nao pega e o foco ficava no no de onde se puxou a linha. So esse insiste; copia e colar nao roubam o foco.
  // Saiu da edicao: esquece a marca, senao o desfazer/refazer remonta o bloco vazio e ele rouba o foco de novo.
  useEffect(() => {
    if (!c.editando) return esquecerRecemCriado(c.id)
    return eraRecemCriado(c.id) ? insistirNoFoco(() => campo.current, () => document.activeElement) : undefined
  }, [c.editando, c.id])
  return c.editando ? (
    <textarea
      ref={campo}
      className={`${p.classe} bloco-campo nodrag nowheel`}
      value={c.atual}
      autoFocus
      placeholder={p.placeholder}
      onChange={(e) => c.setTexto(e.target.value)}
      onBlur={c.parar}
      onKeyDown={(e) => e.key === 'Escape' && c.parar()}
    />
  ) : (
    <div className={`${p.classe} bloco-leitura`} title="Clique de novo para escrever" onDoubleClick={() => c.setEditando(true)} {...clique}>
      {c.atual}
    </div>
  )
}

function Sticky({ bloco, acoes, selecionado, arrastando }: PropsConteudo<Extract<Bloco, { tipo: 'sticky' }>>): JSX.Element {
  const c = useCampo(bloco, acoes, bloco.texto)
  return (
    <div className={`bloco bloco-sticky cor-${bloco.cor}${classeFonte(bloco)}`}>
      <Campo c={c} classe="bloco-texto" placeholder="Escreva aqui" no={{ selecionado, arrastando }} />
    </div>
  )
}

function Forma({ bloco, acoes, largura, altura, selecionado, arrastando }: PropsConteudo<Extract<Bloco, { tipo: 'forma' }>>): JSX.Element {
  const c = useCampo(bloco, acoes, bloco.texto)
  return (
    <BlocoForma bloco={bloco} largura={largura} altura={altura} classeFonte={classeFonte(bloco).trim()}>
      <Campo c={c} classe="bloco-texto bloco-centro" placeholder="Texto" no={{ selecionado, arrastando }} />
    </BlocoForma>
  )
}

function Texto({ bloco, acoes, selecionado, arrastando }: PropsConteudo<Extract<Bloco, { tipo: 'texto' }>>): JSX.Element {
  const c = useCampo(bloco, acoes, bloco.texto)
  const clique = useCliqueEdita(selecionado, () => c.setEditando(true))
  const html = useMemo(() => (c.editando ? '' : renderizarMarkdown(c.atual)), [c.editando, c.atual])
  return (
    <div className={`bloco bloco-livre tamanho-${bloco.tamanho}${classeFonte(bloco)}`}>
      {c.editando ? (
        <Campo c={c} classe="bloco-texto" placeholder="Escreva em markdown" no={{ selecionado, arrastando }} />
      ) : (
        <div
          className="bloco-md nowheel"
          title="Clique de novo para escrever"
          onDoubleClick={() => c.setEditando(true)}
          onPointerDown={clique.onPointerDown}
          onClick={(e) => {
            if ((e.target as Element).closest('a')) e.preventDefault()
            clique.onClick(e)
          }}
          dangerouslySetInnerHTML={{ __html: html || '<p class="bloco-vazio">Duplo clique para escrever</p>' }}
        />
      )}
    </div>
  )
}

const CONTEUDO: { [T in Bloco['tipo']]: (p: PropsConteudo<Extract<Bloco, { tipo: T }>>) => JSX.Element } = {
  sticky: Sticky,
  forma: Forma,
  texto: Texto,
  frame: FrameNode,
}

/** Bloco do espaco de planejamento (F1, T37.4): o bloco inteiro arrasta; editando, so o campo nao (a moldura sim). */
function BlocoNodeBase({ data, selected, dragging, width, height }: NodeProps<BlocoNo>): JSX.Element {
  const { bloco, acoes, recarga } = data
  const Conteudo = CONTEUDO[bloco.tipo] as (p: PropsConteudo<Bloco>) => JSX.Element
  const min = MINIMO_BLOCO[bloco.tipo]
  const [escondidas, setEscondidas] = useState(false)
  return (
    <>
      <NodeResizer minWidth={min.l} minHeight={min.a} isVisible={selected} handleClassName="alca-bloco" lineClassName="borda-bloco" />
      <PontaCentro />
      <BolinhasBloco escondidas={escondidas} aoClicar={(lado) => acoes.clonar(bloco.id, lado)} />
      {/* recarga: o campo recomeca do texto novo quando outra mao trocou o bloco */}
      <Conteudo
        key={recarga}
        bloco={bloco}
        acoes={acoes}
        selecionado={!!selected}
        arrastando={!!dragging}
        aoEditar={setEscondidas}
        largura={width ?? bloco.caixa.largura}
        altura={height ?? bloco.caixa.altura}
      />
    </>
  )
}

export const BlocoNode = memo(BlocoNodeBase)
