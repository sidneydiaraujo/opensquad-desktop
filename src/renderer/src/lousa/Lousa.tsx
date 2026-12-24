import {
  Background,
  ReactFlow,
  useNodesState,
  useStore,
  ViewportPortal,
  type Node,
  type NodeChange,
  type ReactFlowInstance,
  type Viewport,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { nomeNoTime } from '../../../shared/time'
import type { EstadoTela, Ligacao, Quadro, Repo } from '../../../shared/model'
import '../estilos/lousa.css'
import '../estilos/novo.css'
import { BarraEnvio } from './BarraEnvio'
import { AvisoLote } from './blocos/AvisoLote'
import { BlocoNode } from './blocos/BlocoNode'
import { ConectorEdge } from './blocos/ConectorEdge'
import { LinhasGuia } from './blocos/LinhasGuia'
import { PontaCentro } from './blocos/PontaCentro'
import { DefsPontas } from './blocos/DefsPontas'
import { ehAncora } from './blocos/setaLivre'
import { useBlocos } from './blocos/useBlocos'
import type { LotesDoAgente } from './blocos/useLotesDoAgente'
import { marcarSelecionados, useUltimoQuadro } from './alvos'
import { abrirGaveta, cliqueNaLousa } from '../lateral/gaveta'
import { aoPedirAviso, aoPedirFoco, aoPedirMostrar, aoPedirNovoQuadro, pedirTemplates } from './foco'
import { algumQuadroVisivel, type NoLousa } from './nos'
import { NovoQuadro } from './NovoQuadro'
import { dadosDaTela } from './linhas'
import { Ferramentas } from './Ferramentas'
import { Minimapa } from './Minimapa'
import { LousaVazia } from './LousaVazia'
import { mostrarLousaVazia } from './quandoVazia'
import { pedirTemplate } from './templates/pedidoDeTemplate'
import { LinhaTime } from './LinhaTime'
import { QuadroNode } from './QuadroNode'
import { SiteNode } from './sites/SiteNode'
import { useSites } from './sites/useSites'
import { useMontarNos } from './useMontarNos'
import { useEstadoLousa } from './useEstadoLousa'
import { useNovoQuadro } from './useNovoQuadro'
import { useVistasSalvas } from './useVistasSalvas'
import { usePanoMeio } from './usePanoMeio'
import { QuadroAmpliado, useAmpliar, type Ampliacao } from './useAmpliar'
import { useLigacoes } from './useLigacoes'
import { useLinhasDaLousa } from './fluxoLinhas'
import { useModoLousa } from './useModoLousa'
import { useSalvarLayout } from './useSalvarLayout'
import { useCompensarEsquerda } from './useCompensarEsquerda'
import { vistaSemEsconder } from './vistaLivre'
import { modoDeCorDoFluxo, useTema } from '../temas/useTema'

// Fora do componente: dentro dele o React Flow recriaria todos os nos a cada render.
const nodeTypes = { quadro: QuadroNode, bloco: BlocoNode, site: SiteNode, ancora: () => <PontaCentro /> }
const edgeTypes = { time: LinhaTime, conector: ConectorEdge }
const OPCOES_FIXAS = {
  minZoom: 0.2,
  maxZoom: 2,
  zoomOnDoubleClick: false,
  deleteKeyCode: null,
  proOptions: { hideAttribution: true },
} as const

/** O zoom parado no CSS: as bolinhas de ligar ficam do mesmo tamanho na tela sem redesenhar bloco nenhum (Fatia 49). */
const escreverZoom = (area: HTMLElement | null, zoom: number): void => area?.style.setProperty('--contra-zoom', String(Math.min(2.6, Math.max(0.7, 1 / zoom))))

/** As opcoes fixas mais o modo de cor do React Flow, que segue o tema da tela (F1b). */
function useOpcoesDoFluxo(): typeof OPCOES_FIXAS & { colorMode: 'light' | 'dark' } {
  const tema = useTema()
  return useMemo(() => ({ ...OPCOES_FIXAS, colorMode: modoDeCorDoFluxo(tema) }), [tema])
}

interface Props {
  /** Muda quando algo fora da lousa (nome de conta) mudou: a lousa recarrega. */
  versao: number
  /** Pastas, quadros e linhas do time mudaram: a lateral (T7.3) e a fila de prontos (A26) acompanham. */
  aoMudarPastas(repos: Repo[], quadros: Quadro[], ligacoes: Ligacao[]): void
  /** Caminho clicado num terminal (T8.3). */
  aoAbrirArquivo(repoId: string, relativo: string): void
}

/** Vista ainda no valor de fabrica: nunca foi movida, entao ajusta para mostrar tudo. */
const vistaIntocada = (v: Viewport): boolean => v.x === 0 && v.y === 0 && v.zoom === 1

/** Zoom/posicao antigos podem deixar tudo fora da tela: sem nenhum quadro visivel, enquadra. */
function enquadrarSeSumiu(i: ReactFlowInstance<NoLousa>, estado: EstadoTela): void {
  if (estado.quadros.length > 0 && !algumQuadroVisivel(estado.quadros, estado.viewport)) {
    window.setTimeout(() => void i.fitView({ maxZoom: 1, duration: 300 }), 50)
  }
}

/**
 * Ao abrir: se um quadro visivel comeca embaixo do topo ou da barra vertical (que flutuam sobre a lousa), a vista anda
 * o minimo para ele sair de baixo (F8c). A vista nova e gravada pelo caminho de sempre.
 */
function destravarDoTopo(
  i: ReactFlowInstance<NoLousa>,
  tela: HTMLElement | null,
  estado: EstadoTela,
  gravar: (viewport: Viewport) => void,
): void {
  if (!tela) return
  const atual = i.getViewport()
  const caixas = estado.quadros.map((q) => q.caixa)
  const nova = vistaSemEsconder(atual, caixas, { largura: tela.clientWidth, altura: tela.clientHeight })
  if (nova === atual) return
  void i.setViewport(nova)
  gravar(nova)
}

/**
 * Pedidos de fora da lousa: barra de cima, notificacao do Windows ou Ctrl+K enquadram um quadro
 * (T8.2); "Novo quadro em <pasta>" do Ctrl+K abre a janelinha com a pasta marcada (T12.1).
 */
function usePedidos(
  { irPara, mostrar }: Pick<Ampliacao, 'irPara' | 'mostrar'>,
  abrirNoCentro: (perfilId?: string, repoId?: string) => void,
  avisar: (texto: string) => void,
): void {
  useEffect(() => aoPedirFoco(irPara), [irPara])
  useEffect(() => aoPedirMostrar(mostrar), [mostrar])
  useEffect(() => aoPedirNovoQuadro((repoId) => abrirNoCentro(undefined, repoId)), [abrirNoCentro])
  // "Enviado para 2 quadros" de uma mensagem mandada pelo Ctrl+K (T25.2)
  useEffect(() => aoPedirAviso(avisar), [avisar])
}

/** Selecao e ultimo quadro usado: para quem vai uma mensagem pronta (T25.2). */
function useAlvos(nos: Node[]): string[] {
  useUltimoQuadro()
  // bloco selecionado nao conta: a mensagem vai so para quadros
  const selecionados = nos.filter((n) => n.selected && n.type === 'quadro').map((n) => n.id)
  const chave = selecionados.join(',')
  useEffect(() => marcarSelecionados(chave ? chave.split(',') : []), [chave])
  return selecionados
}

/** Nome do agente para o aviso de lote (T42.5); quadro ja fechado vira "Um agente". */
function useNomeDoAgente(estado: EstadoTela | null): (quadroId: string) => string {
  return useCallback(
    (id: string) => (estado?.quadros.some((q) => q.id === id) ? nomeNoTime(dadosDaTela(estado), id) : 'Um agente'),
    [estado],
  )
}

interface PropsAvisos {
  erro: string | null
  aviso: string | null
  aoFecharErro(): void
  lotes: LotesDoAgente
  estado: EstadoTela | null
}

function Avisos(p: PropsAvisos): React.JSX.Element {
  const { erro, aviso, lotes } = p
  const nome = useNomeDoAgente(p.estado)
  return (
    <>
      <AvisoLote avisos={lotes.avisos} nome={nome} aoDesfazer={lotes.desfazer} aoFechar={lotes.fechar} />
      {erro && (
        <p className="lousa-erro" data-sobre-lousa role="alert" title="Clique para fechar" onClick={p.aoFecharErro}>
          {erro}
        </p>
      )}
      {!erro && aviso && (
        <p className="lousa-aviso" data-sobre-lousa role="status">
          {aviso}
        </p>
      )}
    </>
  )
}

/** Mudancas dos nos: o frame arrastado leva os de dentro (T39.6), depois quadros e blocos cada um com a sua parte. */
function juntarMudancas(
  blocos: Pick<ReturnType<typeof useBlocos>, 'expandirMudancas' | 'aoMudarNos'>,
  aoMudar: (m: NodeChange<NoLousa>[]) => void,
  aoMudarSites: (m: NodeChange<NoLousa>[]) => void,
): (m: NodeChange<NoLousa>[]) => void {
  return (m) => {
    const todas = blocos.expandirMudancas(m.filter((x) => !('id' in x) || !ehAncora(x.id)))
    aoMudar(todas)
    blocos.aoMudarNos(todas)
    aoMudarSites(todas)
  }
}

/**
 * Veu do quadro ampliado (F6a, foto ampliado.png): cobre a parte da lousa que esta na tela, abaixo do quadro
 * ampliado. Mora dentro da vista do React Flow (ViewportPortal) para o quadro poder subir por cima dele
 * (quadro-moldura.css); o resto da tela (topo, barra, zoom) fica fora e continua por cima. Clique volta.
 */
function VeuAmpliado({ aoVoltar }: { aoVoltar(): void }): React.JSX.Element {
  const [x, y, zoom] = useStore((s) => s.transform)
  const largura = useStore((s) => s.width)
  const altura = useStore((s) => s.height)
  const estilo = { left: -x / zoom, top: -y / zoom, width: largura / zoom, height: altura / zoom, '--zoom-veu': zoom }
  return (
    <ViewportPortal>
      <div
        data-sobre-lousa
        className="veu-ampliado nopan"
        style={estilo as React.CSSProperties}
        title="Clique para voltar à lousa"
        onClick={aoVoltar}
        // duplo clique no veu nao abre quadro novo na lousa de baixo
        onDoubleClick={(e) => e.stopPropagation()}
      />
    </ViewportPortal>
  )
}

/** Classe da lousa: o modo, o quadro ampliado (veu) e varios quadros selecionados (selo ✓, F6a). */
function classeDaLousa(modo: string, ampliado: string | null, selecionados: number): string {
  return ['lousa', modo, ampliado ? 'lousa-ampliada' : '', selecionados >= 2 ? 'lousa-varios' : ''].filter(Boolean).join(' ')
}

/** A janelinha "Novo quadro" (duplo clique no vazio, ＋, Ctrl+K), com a conta e a pasta ja marcadas. */
function JanelaNovo(p: {
  estado: EstadoTela
  novo: ReturnType<typeof useNovoQuadro>
  tirarPasta: ReturnType<typeof useEstadoLousa>['tirarPasta']
}): React.JSX.Element | null {
  const { estado, novo } = p
  if (!novo.novo) return null
  return (
    <NovoQuadro
      perfis={estado.perfis}
      repos={estado.repos}
      quadros={estado.quadros}
      perfilInicial={novo.novo.perfilId}
      repoInicial={novo.novo.repoId} doBloco={!!novo.novo.blocoOrigem}
      sites={estado.sites ?? []}
      aoCriarSite={novo.criarSite}
      tela={novo.novo.tela}
      aoCriar={novo.criar}
      aoCriarLivre={novo.criarLivre}
      aoNovaPasta={novo.pastaNova}
      aoTirarPasta={p.tirarPasta}
      aoCancelar={novo.cancelar}
    />
  )
}

export function Lousa({ versao, aoMudarPastas, aoAbrirArquivo }: Props): React.JSX.Element {
  const instancia = useRef<ReactFlowInstance<NoLousa> | null>(null)
  const area = useRef<HTMLDivElement>(null)
  const opcoes = useOpcoesDoFluxo()
  const ampliacao = useAmpliar(instancia, area)
  const { estado, setEstado, erro, limparErro, aviso, setAviso, falhou, acoes, tirarPasta } = useEstadoLousa(versao, {
    abrirArquivo: aoAbrirArquivo,
    ampliar: ampliacao.ampliar,
    aoMudarPastas,
  })
  const [nos, setNos, aoMudarNos] = useNodesState<NoLousa>([])
  const novo = useNovoQuadro({ instancia, area, setEstado })
  const blocos = useBlocos({ instancia, area, nos, setNos, avisar: setAviso, abrirAgente: novo.abrirDoBloco })
  const { aoMudar, aoMoverVista } = useSalvarLayout({ nos, aoMudarNos, viewportInicial: estado?.viewport, aoFalhar: falhou })
  const sites = useSites({ setEstado, nos, avisar: setAviso })
  const aoMudarTudo = juntarMudancas(blocos, aoMudar, sites.aoMudarNos)
  const aoApertarMeio = usePanoMeio(instancia, aoMoverVista, ampliacao.esquecer)
  useCompensarEsquerda(instancia, area, aoMoverVista)
  usePedidos(ampliacao, novo.abrirNoCentro, setAviso)
  const selecionados = useAlvos(nos)
  useMontarNos(estado, acoes, sites.acoes, setNos)
  useVistasSalvas({ instancia, estado, setEstado, nos, setNos, aoMoverVista, avisar: setAviso })
  const time = useLigacoes({ estado, setEstado, avisar: setAviso, instancia })
  const modo = useModoLousa()
  const { linhas, arestas } = useLinhasDaLousa(time.flow, blocos, instancia) // time ou conector (T39.4)
  // as pontas soltas das setas entram so aqui, nunca no estado dos nos (Fatia 49)
  const nosDaTela = useMemo(() => (blocos.ancoras.length > 0 ? [...nos, ...(blocos.ancoras as unknown as NoLousa[])] : nos), [nos, blocos.ancoras])
  // quadro fechado enquanto ampliado: sem veu
  const ampliado = nos.some((n) => n.id === ampliacao.ampliado) ? ampliacao.ampliado : null
  const desmarcar = useCallback(() => setNos((ns) => ns.map((n) => (n.selected ? { ...n, selected: false } : n))), [setNos])
  return (
    <div
      className={classeDaLousa(modo.classe, ampliado, selecionados.length)}
      ref={area}
      onMouseDownCapture={aoApertarMeio}
      onDoubleClick={novo.aoDuploClique}
      onDragOver={novo.aoArrastarPorCima}
      onDrop={novo.aoSoltar}
    >
      <Avisos erro={erro} aoFecharErro={limparErro} aviso={aviso} lotes={blocos.lotes} estado={estado} />
      <BarraEnvio quadroIds={selecionados} aoDesmarcar={desmarcar} />
      {estado && (
        <QuadroAmpliado.Provider value={ampliado}>
          <ReactFlow
            nodes={nosDaTela}
            {...linhas}
            {...modo.flow} {...opcoes}
            edges={arestas}
            onNodesChange={aoMudarTudo}
            {...blocos.escolha}
            // roda, arrastar no vazio, minimapa: mexida do usuario (com evento) desfaz o "ampliado" e o veu
            onMoveStart={(evento) => evento && ampliacao.esquecer()}
            onMoveEnd={(_, viewport) => (escreverZoom(area.current, viewport.zoom), aoMoverVista(viewport))}
            // clique no vazio da lousa fecha a gaveta solta; a fixa fica (F8c)
            onPaneClick={cliqueNaLousa}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onInit={(i) => {
              instancia.current = i
              escreverZoom(area.current, i.getZoom())
              enquadrarSeSumiu(i, estado)
              destravarDoTopo(i, area.current, estado, aoMoverVista)
            }}
            defaultViewport={estado.viewport}
            fitView={vistaIntocada(estado.viewport)}
            fitViewOptions={{ maxZoom: 1 }}
          >
            <Background gap={22} size={2.2} />
            {/* dentro do ReactFlow, acima do fundo; some com quadro ou bloco (F13, foto cena-vazia.png) */}
            {mostrarLousaVazia(estado.quadros.length + (estado.sites?.length ?? 0), nos.filter((n) => n.type === 'bloco').length) && (
              <LousaVazia aoNovoQuadro={() => novo.abrirNoCentro()} aoTemplates={pedirTemplates} aoTemplate={pedirTemplate} aoRetomar={() => abrirGaveta('historico')} />
            )}
            <Ferramentas modo={modo} blocos={blocos} aoNovoQuadro={() => novo.abrirNoCentro()} />
            <Minimapa />
            {blocos.barra}
            <LinhasGuia />
            <DefsPontas />
            {ampliado && <VeuAmpliado aoVoltar={ampliacao.voltar} />}
          </ReactFlow>
        </QuadroAmpliado.Provider>
      )}
      {time.menu}{blocos.menu}{blocos.templates.painel}
      {estado && <JanelaNovo estado={estado} novo={novo} tirarPasta={tirarPasta} />}
    </div>
  )
}
