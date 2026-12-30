import type { NodeProps } from '@xyflow/react'
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type JSX, type KeyboardEvent } from 'react'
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
import { grupoAberto } from '../esquema/janelas'
import { useLetraQueCabe } from '../esquema/caber'
import { EnfeitesBloco } from '../esquema/EnfeitesBloco'
import { aoPedirEscrita, letrasGuardadas, nasceuDoTeclado, terminarCadeia } from '../esquema/escrita'
import { letraDoBloco } from '../../../../shared/blocos/letra'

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
    terminarCadeia(bloco.id)
  }
  // travado nao se escreve; num grupo, so depois de entrar nele com dois cliques (Fatia 53)
  const escrever = (): void => {
    if (!bloco.travado && (!bloco.grupo || bloco.grupo === grupoAberto.ler())) setEditando(true)
  }
  const dois = (): void => {
    if (bloco.grupo && bloco.grupo !== grupoAberto.ler()) acoes.abrirGrupo(bloco.id)
    else escrever()
  }
  /** Tab e Enter continuam o esquema; Enter so em bloco que nasceu do teclado: nos outros ele pula linha. */
  const tecla = (e: KeyboardEvent): void => {
    const seguido = nasceuDoTeclado(bloco.id)
    const nada = seguido && atual.trim() === ''
    const limpa = !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && !e.nativeEvent.isComposing
    if (e.key === 'Escape' || (e.key === 'Enter' && limpa && nada)) {
      e.preventDefault()
      parar()
      if (nada) acoes.desistir(bloco.id)
    } else if (limpa && (e.key === 'Tab' || (e.key === 'Enter' && seguido))) {
      e.preventDefault()
      parar()
      if (e.key === 'Tab') acoes.filho(bloco.id)
      else acoes.irmao(bloco.id)
    } else if (e.ctrlKey && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'b') {
      e.preventDefault()
      acoes.negritar(bloco.id)
    }
  }
  const atualEscrever = useRef(escrever)
  useEffect(() => {
    atualEscrever.current = escrever
  })
  useEffect(() => aoPedirEscrita(bloco.id, () => atualEscrever.current()), [bloco.id])
  return { id: bloco.id, atual, setTexto, editando, escrever, dois, parar, tecla }
}

function Campo(p: { c: ReturnType<typeof useCampo>; placeholder: string; classe: string; no: EstadoNo; estilo?: CSSProperties; cabe?: { maior: number; chave: string } | null }): JSX.Element {
  const { c } = p
  const campo = useRef<HTMLTextAreaElement>(null)
  const leitura = useRef<HTMLDivElement>(null)
  const clique = useCliqueEdita(p.no.selecionado, c.escrever)
  const px = useLetraQueCabe(c.editando ? campo : leitura, !!p.cabe, p.cabe?.maior ?? 0, `${p.cabe?.chave}|${c.atual || p.placeholder}`)
  const letra = px === null ? undefined : { fontSize: px }
  // o que foi digitado antes de o campo existir
  const receber = (): void => {
    const antes = letrasGuardadas(c.id)
    if (antes) c.setTexto(c.atual + antes)
  }
  const aoReceber = useRef(receber)
  useEffect(() => {
    aoReceber.current = receber
  })
  useEdicaoSegueONo(p.no, c.editando, c.parar, () => campo.current)
  // O sticky que nasce de um conector solto no vazio nasce escondido (o React Flow ainda nao mediu): o autoFocus
  // nao pega e o foco ficava no no de onde se puxou a linha. So esse insiste; copia e colar nao roubam o foco.
  // Saiu da edicao: esquece a marca, senao o desfazer/refazer remonta o bloco vazio e ele rouba o foco de novo.
  useEffect(() => {
    if (!c.editando) return esquecerRecemCriado(c.id)
    if (document.activeElement === campo.current) aoReceber.current()
    return eraRecemCriado(c.id) ? insistirNoFoco(() => campo.current, () => document.activeElement, { aoPegar: () => aoReceber.current() }) : undefined
  }, [c.editando, c.id])
  return c.editando ? (
    <textarea
      ref={campo}
      className={`${p.classe} bloco-campo nodrag nowheel`}
      value={c.atual}
      style={{ ...estiloDoCampo(p.estilo), ...letra }}
      autoFocus
      placeholder={p.placeholder}
      onChange={(e) => c.setTexto(e.target.value)}
      onFocus={receber}
      onBlur={c.parar}
      onKeyDown={c.tecla}
    />
  ) : (
    <div ref={leitura} className={`${p.classe} bloco-leitura`} title="Clique de novo para escrever" style={{ ...p.estilo, ...letra }} onDoubleClick={c.dois} {...clique}>
      {c.atual}
    </div>
  )
}

/** O que muda a letra que cabe, fora o texto. null = o bloco nao encolhe a letra. */
const encolhe = (b: Extract<Bloco, { tipo: 'sticky' | 'forma' }>, largura: number, altura: number): { maior: number; chave: string } | null =>
  b.caber ? { maior: letraDoBloco(b), chave: [b.tipo === 'forma' ? b.forma : b.tipo, Math.round(largura), Math.round(altura), fonteDoBloco(b), b.negrito ?? ''].join('|') } : null

function Sticky({ bloco, acoes, selecionado, arrastando, largura, altura }: PropsConteudo<Extract<Bloco, { tipo: 'sticky' }>>): JSX.Element {
  const c = useCampo(bloco, acoes, bloco.texto)
  return (
    <div className={`bloco bloco-sticky cor-${bloco.cor}${classeFonte(bloco)}`} style={estiloDaLetra(bloco)}>
      <Campo c={c} classe="bloco-texto" placeholder="Escreva aqui" no={{ selecionado, arrastando }} estilo={estiloDoTexto(bloco)} cabe={encolhe(bloco, largura, altura)} />
    </div>
  )
}

function Forma({ bloco, acoes, largura, altura, selecionado, arrastando }: PropsConteudo<Extract<Bloco, { tipo: 'forma' }>>): JSX.Element {
  const c = useCampo(bloco, acoes, bloco.texto)
  return (
    <BlocoForma bloco={bloco} largura={largura} altura={altura} classeFonte={classeFonte(bloco).trim()} estilo={estiloDaLetra(bloco)}>
      <Campo c={c} classe="bloco-texto bloco-centro" placeholder="Texto" no={{ selecionado, arrastando }} estilo={estiloDoTexto(bloco)} cabe={encolhe(bloco, largura, altura)} />
    </BlocoForma>
  )
}

function Texto({ bloco, acoes, selecionado, arrastando, largura, noCanto }: PropsConteudo<Extract<Bloco, { tipo: 'texto' }>>): JSX.Element {
  const c = useCampo(bloco, acoes, bloco.texto)
  // puxando pelo canto, a letra segue a largura ao vivo; solto, vale a escala gravada (o eco traz a nova)
  const escala = noCanto ? escalaPeloCanto(escalaDoBloco(bloco), bloco.caixa.largura, largura) : escalaDoBloco(bloco)
  const clique = useCliqueEdita(selecionado, c.escrever)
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
          onDoubleClick={c.dois}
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
  const { bloco, acoes, recarga, ramo } = data
  const Conteudo = CONTEUDO[bloco.tipo] as (p: PropsConteudo<Bloco>) => JSX.Element
  const min = MINIMO_BLOCO[bloco.tipo]
  const [escondidas, setEscondidas] = useState(false)
  const noCanto = useNoCanto(bloco)
  return (
    <>
      <AlcasBloco id={bloco.id} visivel={!!selected && !bloco.travado} min={min} escalaPeloCanto={bloco.tipo === 'texto' ? { aoPuxarCanto: noCanto.ligar } : undefined} />
      <PontaCentro />
      <BolinhasBloco escondidas={escondidas || !!bloco.travado} aoClicar={(lado) => acoes.clonar(bloco.id, lado)} />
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
      <EnfeitesBloco bloco={bloco} ramo={ramo} aoRecolher={(como) => acoes.recolher(bloco.id, como)} />
    </>
  )
}

export const BlocoNode = memo(BlocoNodeBase)
