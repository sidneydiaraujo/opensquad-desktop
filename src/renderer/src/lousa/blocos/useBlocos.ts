import type { NodeChange, ReactFlowInstance, XYPosition } from '@xyflow/react'
import { createElement, useCallback, useEffect, useMemo, useRef, type Dispatch, type JSX, type RefObject, type SetStateAction } from 'react'
import { novoIdBloco, TAMANHO_NOVO, type Bloco, type Caixa, type DocumentoBlocos, type Ponta, type TipoForma } from '../../../../shared/blocos'
import type { Op } from '../../../../shared/blocos/ops'
import { aoPedirNovoBloco, type TipoBlocoNovo } from '../foco'
import { caixaDoNo } from '../nos'
import type { NoLousa } from '../nos'
import { propsDaBarra } from './barra'
import { BarraSelecao } from './BarraSelecao'
import { consumirCantos, opsDeEscala } from './escalaTexto'
import { useFontesProntas } from './fontesProntas'
import { mesclarComTela, montarNosDeBlocos, type AcoesBloco, type BlocoNo } from './nosDeBlocos'
import { useGuias } from './useGuias'
import { useArrastarFrame } from './useArrastarFrame'
import { lugarDoBloco } from './lugarDoBloco'
import { marcarRecemCriado } from './recemCriados'
import { useDesfazer } from './useDesfazer'
import { useDocumento } from './useDocumento'
import { useLotesDoAgente, useReceberLotes, type LotesDoAgente } from './useLotesDoAgente'
import { useSelecaoBlocos, type AcoesSelecao } from './useSelecaoBlocos'
import { useTeclasLousa } from '../useTeclasLousa'
import type { ArestaConector } from './arestasConectores'
import { opsSoltarSetas } from '../../../../shared/blocos/arranjo'
import type { Base } from '../esquema/base'
import { criarLigar } from '../esquema/ligar'
import { useEscolherAoChegar } from '../esquema/useEscolherAoChegar'
import { useEsquema, type AcoesEsquema } from '../esquema/useEsquema'
import { useAtalhosDoEsquema } from '../esquema/useTeclasEsquema'
import { usePincel } from '../esquema/usePincel'
import { useGrupos, type EscolhaDeGrupos } from '../esquema/useGrupos'
import { opsDasPontasNoFrame, type AncoraNo } from './setaLivre'
import { useConectores } from './useConectores'
import { setasDaSelecao } from './setasDaSelecao'
import { useTemplates } from '../templates/useTemplates'
import { useGestoConector } from './useGestoConector'
import { opsCloneLigado } from './novoConector'
import { useMenuConector } from './useMenuConector'
import type { FluxoConector } from '../fluxoLinhas'

interface Opcoes {
  instancia: RefObject<ReactFlowInstance<NoLousa> | null>
  area: RefObject<HTMLDivElement | null>
  nos: NoLousa[]
  setNos: Dispatch<SetStateAction<NoLousa[]>>
  avisar(texto: string): void
  /** "Abrir agente" com o bloco (T40.4): a janela do quadro novo, do useNovoQuadro. */
  abrirAgente?(bloco: Bloco): void
}

/** Bloco novo no ponto dado (centro da caixa), em cima dos outros. Puro. */
export function novoBloco(tipo: TipoBlocoNovo, centro: { x: number; y: number }, zAcima: number): Bloco {
  const { largura, altura } = TAMANHO_NOVO[tipo]
  return novoBlocoNaCaixa(tipo, { x: Math.round(centro.x - largura / 2), y: Math.round(centro.y - altura / 2), largura, altura }, zAcima)
}

/** Bloco novo na caixa dada (o desenhado com o mouse, 0.4.20). `forma` so vale para o tipo forma (T43.2). Puro. */
export function novoBlocoNaCaixa(tipo: TipoBlocoNovo, caixa: Caixa, zAcima: number, forma: TipoForma = 'retangulo'): Bloco {
  const base = {
    id: novoIdBloco(),
    caixa,
    z: zAcima,
    rev: 0,
    origem: { de: 'usuario' as const },
  }
  if (tipo === 'sticky') return { ...base, tipo, texto: '', cor: 'amarelo' }
  if (tipo === 'frame') return { ...base, tipo, titulo: '', cor: 'cinza' }
  if (tipo === 'forma') return { ...base, tipo, forma, texto: '', cor: 'azul', borda: 'azul' }
  return { ...base, tipo, texto: '', tamanho: 'm' }
}

/** Cria o bloco na caixa (desenhado, 0.4.20) e atende o Ctrl+K "Novo sticky / forma / texto / frame" no centro. */
function useCriarBloco({ area, instancia, docRef, enviar, nosRef, avisar }: {
  area: RefObject<HTMLDivElement | null>
  instancia: RefObject<ReactFlowInstance<NoLousa> | null>
  docRef: RefObject<DocumentoBlocos>
  enviar: (ops: Op[]) => Promise<unknown>
  nosRef: RefObject<NoLousa[]>
  avisar: (texto: string) => void
}): (tipo: TipoBlocoNovo, caixa: Caixa, forma?: TipoForma) => void {
  const criarNaCaixa = useCallback(
    (tipo: TipoBlocoNovo, pedida: Caixa, forma?: TipoForma) => {
      const zs = docRef.current.blocos.map((b) => b.z)
      // frame nasce abaixo de todos; os outros, em cima
      const z = tipo === 'frame' ? Math.min(0, ...zs) - 1 : Math.max(-1, ...zs) + 1
      // em cima de um terminal ou site o bloco sumiria atras dele: vai para o lugar livre mais perto
      const quadros = nosRef.current.filter((n) => n.type !== 'bloco').map(caixaDoNo)
      const { caixa, movida } = lugarDoBloco(tipo, pedida, quadros)
      if (movida) avisar('O bloco foi para um espaço livre: em cima do quadro, ele ficaria escondido')
      const bloco = novoBlocoNaCaixa(tipo, caixa, z, forma)
      // o campo (ou o titulo do frame) ja abre com o cursor piscando
      marcarRecemCriado(bloco.id)
      void enviar([{ op: 'criar', bloco }])
    },
    [enviar, docRef, nosRef, avisar],
  )
  useEffect(
    () =>
      aoPedirNovoBloco((tipo) => {
        const r = area.current?.getBoundingClientRect()
        const centro = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 600, y: 400 }
        const naLousa = instancia.current?.screenToFlowPosition(centro) ?? centro
        criarNaCaixa(tipo, novoBloco(tipo, naLousa, 0).caixa)
      }),
    [area, instancia, criarNaCaixa],
  )
  return criarNaCaixa
}

/** Ids que o usuario acabou de soltar ou de redimensionar. */
function idsQueTerminaram(mudancas: NodeChange[]): Set<string> {
  const ids = new Set<string>()
  for (const m of mudancas) {
    if ((m.type === 'position' && m.dragging === false) || (m.type === 'dimensions' && m.resizing === false)) ids.add(m.id)
  }
  return ids
}

const mesmaCaixa = (a: Bloco['caixa'], b: Bloco['caixa']): boolean =>
  a.x === b.x && a.y === b.y && a.largura === b.largura && a.altura === b.altura

/** O que as mudancas do React Flow ja disseram sobre cada no, mesmo que a tela ainda nao tenha renderizado. */
export type Pendentes = Map<string, { position?: XYPosition; width?: number; height?: number }>

/** Guarda a ultima posicao e o ultimo tamanho de cada no que o React Flow mexeu. */
export function lembrarPendentes(pendentes: Pendentes, mudancas: NodeChange[]): void {
  for (const m of mudancas) {
    if (m.type === 'position' && m.position) pendentes.set(m.id, { ...pendentes.get(m.id), position: m.position })
    if (m.type === 'dimensions' && m.dimensions) {
      pendentes.set(m.id, { ...pendentes.get(m.id), width: m.dimensions.width, height: m.dimensions.height })
    }
  }
}

/** Os nos com o que ainda nao chegou da renderizacao por cima (so os ids dados). */
export function sobrePendentes(nos: NoLousa[], pendentes: Pendentes, ids: Set<string>): NoLousa[] {
  return nos.map((no) => (ids.has(no.id) && pendentes.has(no.id) ? { ...no, ...pendentes.get(no.id) } : no))
}

/** O `mover` do que o usuario acabou de soltar ou redimensionar: so quem mudou de verdade. Puro. */
export function moverDoQueMudou(mudancas: NodeChange[], nos: NoLousa[], doc: DocumentoBlocos): Op | null {
  const terminou = idsQueTerminaram(mudancas)
  if (terminou.size === 0) return null
  const porId = new Map(doc.blocos.map((b) => [b.id, b]))
  const caixas: Array<{ id: string; caixa: Bloco['caixa'] }> = []
  for (const no of nos) {
    const bloco = no.type === 'bloco' && terminou.has(no.id) ? porId.get(no.id) : undefined
    if (bloco && !mesmaCaixa(caixaDoNo(no), bloco.caixa)) caixas.push({ id: no.id, caixa: caixaDoNo(no) })
  }
  return caixas.length > 0 ? { op: 'mover', caixas } : null
}

/** So quem mudou de lugar sem mudar de tamanho: puxar a borda nao solta as setas do "Organizar". */
const andaram = (op: Op | null, doc: DocumentoBlocos): string[] =>
  op?.op !== 'mover' ? [] : op.caixas.flatMap(({ id, caixa: c }) => {
    const a = doc.blocos.find((b) => b.id === id)?.caixa
    return a && a.largura === c.largura && a.altura === c.altura ? [id] : []
  })

/** A barra recebe o id; quem abre a janela precisa do bloco inteiro (T40.4). */
function comAbrir(selecao: AcoesSelecao, docRef: RefObject<DocumentoBlocos>, abrir?: (bloco: Bloco) => void): AcoesSelecao {
  if (!abrir) return selecao
  const abrirAgente = (id: string): void => {
    const bloco = docRef.current.blocos.find((b) => b.id === id)
    if (bloco) abrir(bloco)
  }
  return { ...selecao, abrirAgente }
}

/**
 * Blocos da lousa (F1, T37.4): o documento mora no main; aqui fica uma copia que acompanha `aoMudar`.
 * Os nos de bloco entram no `setNos` sem tocar nos de quadro.
 */
export function useBlocos({ instancia, area, nos, setNos, avisar, abrirAgente }: Opcoes): {
  aoMudarNos(mudancas: NodeChange<NoLousa>[]): void
  expandirMudancas(m: NodeChange<NoLousa>[]): NodeChange<NoLousa>[]
  selecao: AcoesSelecao
  barra: JSX.Element
  conectores: ArestaConector[]
  /** Pontas soltas das setas: nos invisiveis so para o <ReactFlow> (Fatia 49). */
  ancoras: AncoraNo[]
  /** Ferramenta Seta (Fatia 49): nasce ja escolhida, com as alcas. */
  criarSeta(de: Ponta, para: Ponta): void
  /** Gesto de desenhar (T39.4), cliques no menu da linha e selecao da linha (T39.5). */
  gesto: FluxoConector
  menu: JSX.Element | null
  /** Painel de templates (T41.3). */
  templates: { painel: JSX.Element | null }
  /** Bloco desenhado com o mouse (0.4.20): nasce na caixa, ja escrevendo. */
  criarNaCaixa(tipo: TipoBlocoNovo, caixa: Caixa, forma?: TipoForma): void
  /** Os botoes da barra de ferramentas (0.4.19); Ctrl+Z e Ctrl+Y ja vem pelo useTeclasLousa. */
  desfazer(): void
  refazer(): void
  /** Avisos "criou N blocos · Desfazer" do que os agentes desenharam (T42.5). */
  lotes: LotesDoAgente
  /** Fatia 53: as acoes do esquema, o que as janelas dela usam e a escolha de grupos e travados. */
  esquema: AcoesEsquema
  base: Base
  doc: DocumentoBlocos
  escolha: EscolhaDeGrupos['fluxo']
} {
  const recebidos = useReceberLotes()
  const { doc, recargas, docRef, enviar: enviarCru } = useDocumento(avisar, recebidos.receber)
  const { enviar, desfazer, refazer } = useDesfazer(enviarCru, avisar)
  const lotes = useLotesDoAgente(recebidos, docRef, enviar)
  const nosRef = useRef(nos)
  const pendentes = useRef<Pendentes>(new Map())
  const fontesProntas = useFontesProntas()
  useEffect(() => {
    nosRef.current = nos
  })

  const escolherAoChegar = useEscolherAoChegar(nos, setNos)
  const base = useMemo<Base>(() => ({ docRef, nosRef, setNos, instancia, area, enviar, avisar, escolherAoChegar }), [docRef, setNos, instancia, area, enviar, avisar, escolherAoChegar])
  const esquema = useEsquema(base)
  const grupos = useGrupos(base)
  useAtalhosDoEsquema(esquema)
  usePincel(esquema.pincelar)

  const acoes = useMemo<AcoesBloco>(
    () => ({
      salvarTexto: (blocoId, texto) => {
        const bloco = docRef.current.blocos.find((b) => b.id === blocoId)
        if (!bloco) return
        const campos = bloco.tipo === 'frame' ? { titulo: texto } : { texto }
        void enviar([{ op: 'atualizar', id: blocoId, revBase: bloco.rev, campos }], { chave: 'texto:' + blocoId })
      },
      clonar: (blocoId, lado) => {
        const ids = { bloco: novoIdBloco(), conector: novoIdBloco() }
        const ops = opsCloneLigado(docRef.current, blocoId, lado, ids)
        if (ops.length === 0) return
        marcarRecemCriado(ids.bloco)
        void enviar(ops)
      },
      filho: esquema.filho,
      irmao: esquema.irmao,
      desistir: esquema.desistir,
      negritar: esquema.negritar,
      recolher: esquema.recolher,
      abrirGrupo: grupos.abrir,
    }),
    [enviar, docRef, esquema, grupos],
  )

  useEffect(() => {
    // a primeira montagem espera as fontes embutidas (ou 1 s): o texto nao pula de tamanho ao abrir
    if (!fontesProntas) return
    setNos((atuais) => {
      const anteriores = new Map(atuais.filter((n): n is BlocoNo => n.type === 'bloco').map((n) => [n.id, n]))
      const novos = montarNosDeBlocos(doc, acoes, recargas, anteriores)
      // posicao e tamanho que o usuario acabou de ajustar valem ate o eco chegar; selecao tambem (ver mesclarComTela)
      const mesclados = novos.map((n) => {
        const antigo = anteriores.get(n.id)
        if (!antigo || antigo === n) return antigo ?? n
        return mesclarComTela(n, antigo)
      })
      return [...atuais.filter((n) => n.type !== 'bloco'), ...mesclados]
    })
  }, [doc, acoes, recargas, setNos, fontesProntas])

  const aoMudarNos = useCallback(
    (mudancas: NodeChange<NoLousa>[]) => {
      // durante o arraste a tela pode renderizar menos vezes do que o React Flow muda: vale o ultimo que ele disse
      lembrarPendentes(pendentes.current, mudancas)
      const terminou = idsQueTerminaram(mudancas)
      const agora = sobrePendentes(nosRef.current, pendentes.current, terminou)
      const op = moverDoQueMudou(mudancas, agora, docRef.current)
      for (const id of terminou) pendentes.current.delete(id)
      // caixa de texto solta pelo canto: a letra vai na mesma chamada (um Ctrl+Z desfaz os dois)
      const cantos = consumirCantos(terminou)
      const larguras = new Map(agora.filter((n) => cantos.has(n.id)).map((n) => [n.id, caixaDoNo(n).largura]))
      const ops = [...(op ? [op] : []), ...(op?.op === 'mover' ? opsDasPontasNoFrame(docRef.current, op.caixas) : []), ...opsDeEscala(cantos, larguras, docRef.current), ...opsSoltarSetas(docRef.current, andaram(op, docRef.current))]
      if (ops.length > 0) void enviar(ops)
    },
    [enviar, docRef],
  )

  // barra (desenhando) e Ctrl+K (no centro)
  const criarNaCaixa = useCriarBloco({ area, instancia, docRef, enviar, nosRef, avisar })

  const zoom = useCallback(() => instancia.current?.getZoom() ?? 1, [instancia])
  const grudar = useGuias(docRef, zoom)
  const comFilhos = useArrastarFrame(docRef, nosRef)
  const expandirMudancas = useCallback((m: NodeChange<NoLousa>[]) => comFilhos(grudar(grupos.expandir(m))), [comFilhos, grudar, grupos])
  const conectores = useConectores({ doc, nos, enviar, avisar, inserir: esquema.inserirNaSeta })
  const selecao = useSelecaoBlocos({ nosRef, docRef, escolherAoChegar, enviar, avisar, arestasSelecionadas: conectores.selecionadas })
  const escolherSeta = conectores.escolher
  const ligar = useMemo(() => criarLigar({ docRef, enviar, escolherSeta, novoId: novoIdBloco }), [docRef, enviar, escolherSeta])
  const criarSeta = useCallback((de: Ponta, para: Ponta) => ligar(de, para, { escolher: true }), [ligar])
  // um keydown na janela; so age quando a tecla e da lousa (foco fora de campo, terminal e janela)
  useTeclasLousa({ desfazer, refazer, apagar: selecao.apagar, copiar: selecao.copiar, colar: selecao.colar, duplicar: selecao.duplicar })

  // barra da selecao (T38.5): entra dentro do <ReactFlow> pela Lousa
  const escolhidos = propsDaBarra(nos, doc.blocos)
  const barra = createElement(BarraSelecao, { ...escolhidos, setas: setasDaSelecao(doc, escolhidos.blocos, conectores.arestas), mudarSetas: conectores.mudar, acoes: comAbrir(selecao, docRef, abrirAgente), esquema })
  const templates = useTemplates({ instancia, area, nos, inserir: selecao.inserirTemplate, avisar })
  const { gesto, menu } = useGestoEMenu({ instancia, doc, enviar, avisar, ligar, inserir: esquema.inserirNaSeta, aoMudarArestas: conectores.aoMudarArestas })
  return { aoMudarNos, expandirMudancas, selecao, barra, conectores: conectores.arestas, ancoras: conectores.ancoras, criarSeta, gesto, menu, templates, lotes, desfazer, refazer, criarNaCaixa, esquema, base, doc, escolha: grupos.fluxo }
}

/** Puxar seta de um bloco (T39.3) e o menu do conector (T39.4), juntos no formato que o ReactFlow pede. */
function useGestoEMenu(
  p: Parameters<typeof useGestoConector>[0] & Parameters<typeof useMenuConector>[0] & { aoMudarArestas: FluxoConector['onEdgesChange'] },
): { gesto: FluxoConector; menu: ReturnType<typeof useMenuConector>['menu'] } {
  const { onConnectStart, onConnectEnd } = useGestoConector(p)
  const { onEdgeClick, onEdgeDoubleClick, menu } = useMenuConector(p)
  const onEdgesChange = p.aoMudarArestas
  const gesto = useMemo<FluxoConector>(
    () => ({ onConnectStart, onConnectEnd, onEdgeClick, onEdgeDoubleClick, onEdgesChange }),
    [onConnectStart, onConnectEnd, onEdgeClick, onEdgeDoubleClick, onEdgesChange],
  )
  return { gesto, menu }
}
