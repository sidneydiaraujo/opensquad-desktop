import {
  Background,
  Controls,
  ReactFlow,
  useNodesState,
  type Node,
  type NodeChange,
  type ReactFlowInstance,
  type Viewport,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useCallback, useEffect, useMemo, useRef, type Dispatch, type SetStateAction } from 'react'
import { nomeNoTime } from '../../../shared/time'
import type { EstadoTela, Ligacao, Quadro, Repo } from '../../../shared/model'
import '../estilos/lousa.css'
import '../estilos/novo.css'
import { BarraEnvio } from './BarraEnvio'
import { BarraFerramentas } from './barra/BarraFerramentas'
import { AvisoLote } from './blocos/AvisoLote'
import { BlocoNode } from './blocos/BlocoNode'
import { CamadaDesenho } from './blocos/CamadaDesenho'
import { ConectorEdge } from './blocos/ConectorEdge'
import { useBlocos } from './blocos/useBlocos'
import type { LotesDoAgente } from './blocos/useLotesDoAgente'
import { marcarSelecionados, useUltimoQuadro } from './alvos'
import { aoPedirAviso, aoPedirFoco, aoPedirMostrar, aoPedirNovoQuadro } from './foco'
import { algumQuadroVisivel, montarNos, type AcoesLousa, type NoLousa } from './nos'
import { NovoQuadro } from './NovoQuadro'
import { juntarComAtuais } from './juntarNos'
import { dadosDaTela } from './linhas'
import { Minimapa } from './Minimapa'
import { LinhaTime } from './LinhaTime'
import { QuadroNode } from './QuadroNode'
import { useEstadoLousa } from './useEstadoLousa'
import { useNovoQuadro } from './useNovoQuadro'
import { useVistasSalvas } from './useVistasSalvas'
import { usePanoMeio } from './usePanoMeio'
import { useAmpliar, type Ampliacao } from './useAmpliar'
import { useLigacoes } from './useLigacoes'
import { useLinhasDaLousa } from './fluxoLinhas'
import { useModoLousa, type ModoDaLousa } from './useModoLousa'
import { useSalvarLayout } from './useSalvarLayout'
import { modoDeCorDoFluxo, useTema } from '../temas/useTema'

// Fora do componente: dentro dele o React Flow recriaria todos os nos a cada render.
const nodeTypes = { quadro: QuadroNode, bloco: BlocoNode }
const edgeTypes = { time: LinhaTime, conector: ConectorEdge }
const OPCOES_FIXAS = {
  minZoom: 0.2,
  maxZoom: 2,
  zoomOnDoubleClick: false,
  deleteKeyCode: null,
  proOptions: { hideAttribution: true },
} as const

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

/** Quadros viram os nos do React Flow sempre que o estado muda; o que nao mudou fica (R4.23). */
function useMontarNos(estado: EstadoTela | null, quadros: AcoesLousa, setNos: Dispatch<SetStateAction<NoLousa[]>>): void {
  useEffect(() => {
    if (!estado) return
    // os blocos tem o proprio efeito (useBlocos): aqui eles passam sem mudar
    setNos((atuais) => [...juntarComAtuais(montarNos(estado, quadros), atuais), ...atuais.filter((n) => n.type === 'bloco')])
  }, [estado, quadros, setNos])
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
        <p className="lousa-erro" role="alert" title="Clique para fechar" onClick={p.aoFecharErro}>
          {erro}
        </p>
      )}
      {!erro && aviso && (
        <p className="lousa-aviso" role="status">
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
): (m: NodeChange<NoLousa>[]) => void {
  return (m) => {
    const todas = blocos.expandirMudancas(m)
    aoMudar(todas)
    blocos.aoMudarNos(todas)
  }
}

/** Zoom no canto de baixo, a barra vertical na borda esquerda (0.4.19) e a camada de desenhar bloco (0.4.20). */
function Ferramentas({ modo, blocos }: { modo: ModoDaLousa; blocos: ReturnType<typeof useBlocos> }): React.JSX.Element {
  const { armar } = modo
  const desarmar = useCallback(() => armar(null), [armar])
  return (
    <>
      <Controls showInteractive={false} />
      <BarraFerramentas
        modo={modo.modo}
        aoMudarModo={modo.definir}
        armada={modo.armada}
        aoArmar={armar}
        aoDesfazer={blocos.desfazer}
        aoRefazer={blocos.refazer}
      />
      {modo.armada && <CamadaDesenho tipo={modo.armada} aoCriar={blocos.criarNaCaixa} aoSair={desarmar} />}
    </>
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
  const aoMudarTudo = juntarMudancas(blocos, aoMudar)
  const aoApertarMeio = usePanoMeio(instancia, aoMoverVista, ampliacao.esquecer)
  usePedidos(ampliacao, novo.abrirNoCentro, setAviso)
  const selecionados = useAlvos(nos)
  useMontarNos(estado, acoes, setNos)
  useVistasSalvas({ instancia, estado, setEstado, nos, setNos, aoMoverVista, avisar: setAviso })
  const time = useLigacoes({ estado, setEstado, avisar: setAviso, instancia })
  const modo = useModoLousa()
  const { linhas, arestas } = useLinhasDaLousa(time.flow, blocos, instancia) // time ou conector (T39.4)
  return (
    <div
      className={`lousa ${modo.classe}`}
      ref={area}
      onMouseDownCapture={aoApertarMeio}
      onDoubleClick={novo.aoDuploClique}
      onDragOver={novo.aoArrastarPorCima}
      onDrop={novo.aoSoltar}
    >
      <Avisos erro={erro} aoFecharErro={limparErro} aviso={aviso} lotes={blocos.lotes} estado={estado} />
      <BarraEnvio quadroIds={selecionados} />
      {estado && (
        <ReactFlow
          nodes={nos}
          {...linhas}
          {...modo.flow} {...opcoes}
          edges={arestas}
          onNodesChange={aoMudarTudo}
          // roda, arrastar no vazio, minimapa: mexida do usuario (com evento) desfaz o "ampliado"
          onMoveStart={(evento) => evento && ampliacao.esquecer()}
          onMoveEnd={(_, viewport) => aoMoverVista(viewport)}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onInit={(i) => {
            instancia.current = i
            enquadrarSeSumiu(i, estado)
          }}
          defaultViewport={estado.viewport}
          fitView={vistaIntocada(estado.viewport)}
          fitViewOptions={{ maxZoom: 1 }}
        >
          <Background gap={22} size={2.2} />
          {/* dentro do ReactFlow: acima do fundo e abaixo dos quadros e blocos (A35) */}
          {estado.quadros.length === 0 && <p className="lousa-vazia">Dê duplo clique na tela para abrir um terminal</p>}
          <Ferramentas modo={modo} blocos={blocos} />
          <Minimapa />
          {blocos.barra}
        </ReactFlow>
      )}
      {time.menu}{blocos.menu}{blocos.templates.painel}
      {estado && novo.novo && (
        <NovoQuadro
          perfis={estado.perfis}
          repos={estado.repos}
          quadros={estado.quadros}
          perfilInicial={novo.novo.perfilId}
          repoInicial={novo.novo.repoId} doBloco={!!novo.novo.blocoOrigem}
          tela={novo.novo.tela}
          aoCriar={novo.criar}
          aoCriarLivre={novo.criarLivre}
          aoNovaPasta={novo.pastaNova}
          aoTirarPasta={tirarPasta}
          aoCancelar={novo.cancelar}
        />
      )}
    </div>
  )
}
