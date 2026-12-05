import { NodeResizer, type NodeProps } from '@xyflow/react'
import { memo, useMemo, useState, type JSX } from 'react'
import type { Bloco } from '../../../../shared/blocos'
import '../../estilos/blocos.css'
import { renderizarMarkdown } from '../../leitor/markdown'
import { useTextoSalvo } from '../useTextoSalvo'
import type { AcoesBloco, BlocoNo } from './nosDeBlocos'

interface PropsConteudo<B extends Bloco> {
  bloco: B
  acoes: AcoesBloco
  selecionado: boolean
}

/** Texto do bloco: duplo clique escreve; sai do campo (ou Esc) e guarda. Bloco novo e vazio ja abre escrevendo. */
function useCampo(bloco: Bloco, acoes: AcoesBloco, texto: string) {
  const { texto: atual, setTexto, salvarJa } = useTextoSalvo(texto, (t) => acoes.salvarTexto(bloco.id, t))
  const [editando, setEditando] = useState(texto === '')
  const parar = (): void => {
    salvarJa()
    setEditando(false)
  }
  return { atual, setTexto, editando, setEditando, parar }
}

function Campo(p: { c: ReturnType<typeof useCampo>; placeholder: string; classe: string }): JSX.Element {
  const { c } = p
  return c.editando ? (
    <textarea
      className={`${p.classe} bloco-campo nodrag nowheel`}
      value={c.atual}
      autoFocus
      placeholder={p.placeholder}
      onChange={(e) => c.setTexto(e.target.value)}
      onBlur={c.parar}
      onKeyDown={(e) => e.key === 'Escape' && c.parar()}
    />
  ) : (
    <div className={`${p.classe} bloco-leitura`} title="Duplo clique para escrever" onDoubleClick={() => c.setEditando(true)}>
      {c.atual}
    </div>
  )
}

function Sticky({ bloco, acoes }: PropsConteudo<Extract<Bloco, { tipo: 'sticky' }>>): JSX.Element {
  const c = useCampo(bloco, acoes, bloco.texto)
  return (
    <div className={`bloco bloco-sticky cor-${bloco.cor}`}>
      <Campo c={c} classe="bloco-texto" placeholder="Escreva aqui" />
    </div>
  )
}

function Forma({ bloco, acoes }: PropsConteudo<Extract<Bloco, { tipo: 'forma' }>>): JSX.Element {
  const c = useCampo(bloco, acoes, bloco.texto)
  return (
    <div className={`bloco bloco-forma forma-${bloco.forma} cor-${bloco.cor} borda-${bloco.borda}`}>
      <Campo c={c} classe="bloco-texto bloco-centro" placeholder="Texto" />
    </div>
  )
}

function Texto({ bloco, acoes }: PropsConteudo<Extract<Bloco, { tipo: 'texto' }>>): JSX.Element {
  const c = useCampo(bloco, acoes, bloco.texto)
  const html = useMemo(() => (c.editando ? '' : renderizarMarkdown(c.atual)), [c.editando, c.atual])
  return (
    <div className={`bloco bloco-livre tamanho-${bloco.tamanho}`}>
      {c.editando ? (
        <Campo c={c} classe="bloco-texto" placeholder="Escreva em markdown" />
      ) : (
        <div
          className="bloco-md nowheel"
          title="Duplo clique para escrever"
          onDoubleClick={() => c.setEditando(true)}
          onClick={(e) => (e.target as Element).closest('a') && e.preventDefault()}
          dangerouslySetInnerHTML={{ __html: html || '<p class="bloco-vazio">Duplo clique para escrever</p>' }}
        />
      )}
    </div>
  )
}

/** Frame ainda nao tem tela nesta fatia (F2): so a moldura e o titulo. */
function Frame({ bloco }: PropsConteudo<Extract<Bloco, { tipo: 'frame' }>>): JSX.Element {
  return (
    <div className={`bloco bloco-frame cor-${bloco.cor}`}>
      <span className="bloco-frame-titulo">{bloco.titulo}</span>
    </div>
  )
}

const CONTEUDO: { [T in Bloco['tipo']]: (p: PropsConteudo<Extract<Bloco, { tipo: T }>>) => JSX.Element } = {
  sticky: Sticky,
  forma: Forma,
  texto: Texto,
  frame: Frame,
}

/** Bloco do espaco de planejamento (F1, T37.4): o bloco inteiro arrasta; so o campo de texto nao. */
function BlocoNodeBase({ data, selected }: NodeProps<BlocoNo>): JSX.Element {
  const { bloco, acoes, recarga } = data
  const Conteudo = CONTEUDO[bloco.tipo] as (p: PropsConteudo<Bloco>) => JSX.Element
  return (
    <>
      <NodeResizer minWidth={60} minHeight={40} isVisible={selected} />
      {/* recarga: o campo recomeca do texto novo quando outra mao trocou o bloco */}
      <Conteudo key={recarga} bloco={bloco} acoes={acoes} selecionado={!!selected} />
    </>
  )
}

export const BlocoNode = memo(BlocoNodeBase)
