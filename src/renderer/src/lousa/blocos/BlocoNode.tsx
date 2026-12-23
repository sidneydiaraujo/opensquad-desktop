import type { NodeProps } from '@xyflow/react'
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type JSX } from 'react'
import { fonteDoBloco, type Bloco } from '../../../../shared/blocos'
import '../../estilos/blocos.css'
import '../../estilos/alca-bloco.css'
import '../../estilos/alinhar.css'
import '../../estilos/fontes.css'
import { renderizarMarkdown } from '../../leitor/markdown'
import { AlcasBloco } from './AlcasBloco'
import { estiloDoCampo, estiloDoTexto } from './alinhar'
import { useTextoSalvo } from '../useTextoSalvo'
import { BlocoForma } from './BlocoForma'
import type { AcoesBloco, BlocoNo } from './nosDeBlocos'
import { BolinhasBloco } from './BolinhasBloco'
import { useCliqueEdita, useEdicaoSegueONo, type EstadoNo } from './cliqueEdita'
import { MINIMO_BLOCO } from './desenhar'
import { FrameNode } from './FrameNode'
import { escalaDoBloco, escalaPeloCanto } from './escalaTexto'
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
  /** So a caixa de texto usa: esta sendo puxada pelo canto (a letra acompanha a largura ao vivo). */
  noCanto?: boolean
  /** So o frame usa: titulo entrou ou saiu de edicao (as bolinhas somem enquanto escreve). */
  aoEditar?(editando: boolean): void
}

/** Classe da fonte do bloco (a gravada ou a padrao do tipo); frame nao tem. */
const classeFonte = (b: Bloco): string => {
  const f = fonteDoBloco(b)
  return f ? ` fonte-${f}` : ''
}

/** Tamanho e peso da letra do bloco (Fatia 52), herdados pelo campo e pela leitura. */
const estiloDaLetra = (b: Bloco, escala = escalaDoBloco(b)): CSSProperties =>
  ({ '--escala': escala, ...(b.tipo !== 'frame' && b.negrito !== undefined ? { fontWeight: b.negrito ? 700 : 400 } : {}) }) as CSSProperties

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

function Campo(p: { c: ReturnType<typeof useCampo>; placeholder: string; classe: string; no: EstadoNo; estilo?: CSSProperties }): JSX.Element {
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
      style={estiloDoCampo(p.estilo)}
      autoFocus
      placeholder={p.placeholder}
      onChange={(e) => c.setTexto(e.target.value)}
      onBlur={c.parar}
      onKeyDown={(e) => e.key === 'Escape' && c.parar()}
    />
  ) : (
    <div className={`${p.classe} bloco-leitura`} title="Clique de novo para escrever" style={p.estilo} onDoubleClick={() => c.setEditando(true)} {...clique}>
      {c.atual}
    </div>
  )
}

function Sticky({ bloco, acoes, selecionado, arrastando }: PropsConteudo<Extract<Bloco, { tipo: 'sticky' }>>): JSX.Element {
  const c = useCampo(bloco, acoes, bloco.texto)
  return (
    <div className={`bloco bloco-sticky cor-${bloco.cor}${classeFonte(bloco)}`} style={estiloDaLetra(bloco)}>
      <Campo c={c} classe="bloco-texto" placeholder="Escreva aqui" no={{ selecionado, arrastando }} estilo={estiloDoTexto(bloco)} />
    </div>
  )
}

function Forma({ bloco, acoes, largura, altura, selecionado, arrastando }: PropsConteudo<Extract<Bloco, { tipo: 'forma' }>>): JSX.Element {
  const c = useCampo(bloco, acoes, bloco.texto)
  return (
    <BlocoForma bloco={bloco} largura={largura} altura={altura} classeFonte={classeFonte(bloco).trim()} estilo={estiloDaLetra(bloco)}>
      <Campo c={c} classe="bloco-texto bloco-centro" placeholder="Texto" no={{ selecionado, arrastando }} estilo={estiloDoTexto(bloco)} />
    </BlocoForma>
  )
}

function Texto({ bloco, acoes, selecionado, arrastando, largura, noCanto }: PropsConteudo<Extract<Bloco, { tipo: 'texto' }>>): JSX.Element {
  const c = useCampo(bloco, acoes, bloco.texto)
  // puxando pelo canto, a letra segue a largura ao vivo; solto, vale a escala gravada (o eco traz a nova)
  const escala = noCanto ? escalaPeloCanto(escalaDoBloco(bloco), bloco.caixa.largura, largura) : escalaDoBloco(bloco)
  const clique = useCliqueEdita(selecionado, () => c.setEditando(true))
  const html = useMemo(() => (c.editando ? '' : renderizarMarkdown(c.atual)), [c.editando, c.atual])
  return (
    <div className={`bloco bloco-livre tamanho-${bloco.tamanho}${classeFonte(bloco)}`} style={estiloDaLetra(bloco, escala)}>
      {c.editando ? (
        <Campo c={c} classe="bloco-texto" placeholder="Escreva em markdown" no={{ selecionado, arrastando }} estilo={estiloDoTexto(bloco)} />
      ) : (
        <div
          className="bloco-md nowheel"
          title="Clique de novo para escrever"
          style={estiloDoTexto(bloco)}
          onDoubleClick={() => c.setEditando(true)}
          onPointerDown={clique.onPointerDown}
          onClick={(e) => {
            if ((e.target as Element).closest('a')) e.preventDefault()
            clique.onClick(e)
          }}
        >
          {/* o miolo e quem tem o markdown: o bloco-md alinha (coluna em flex) sem mexer nas margens de dentro */}
          <div className="bloco-md-int" dangerouslySetInnerHTML={{ __html: html || '<p class="bloco-vazio">Duplo clique para escrever</p>' }} />
        </div>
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

/** A previa da letra pelo canto dura do inicio do arraste ate o documento trazer a caixa (ou a escala) nova. */
function useNoCanto(bloco: Bloco): { ligado: boolean; ligar(): void } {
  const [ligado, setLigado] = useState(false)
  const escala = escalaDoBloco(bloco)
  useEffect(() => setLigado(false), [bloco.caixa.largura, escala])
  return useMemo(() => ({ ligado, ligar: () => setLigado(true) }), [ligado])
}

/** Bloco do espaco de planejamento (F1, T37.4): o bloco inteiro arrasta; editando, so o campo nao (a moldura sim). */
function BlocoNodeBase({ data, selected, dragging, width, height }: NodeProps<BlocoNo>): JSX.Element {
  const { bloco, acoes, recarga } = data
  const Conteudo = CONTEUDO[bloco.tipo] as (p: PropsConteudo<Bloco>) => JSX.Element
  const min = MINIMO_BLOCO[bloco.tipo]
  const [escondidas, setEscondidas] = useState(false)
  const noCanto = useNoCanto(bloco)
  return (
    <>
      <AlcasBloco id={bloco.id} visivel={!!selected} min={min} escalaPeloCanto={bloco.tipo === 'texto' ? { aoPuxarCanto: noCanto.ligar } : undefined} />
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
        noCanto={noCanto.ligado}
        largura={width ?? bloco.caixa.largura}
        altura={height ?? bloco.caixa.altura}
      />
    </>
  )
}

export const BlocoNode = memo(BlocoNodeBase)
