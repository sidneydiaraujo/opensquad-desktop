import type { ReactFlowInstance } from '@xyflow/react'
import { useCallback, useState, type Dispatch, type RefObject, type SetStateAction } from 'react'
import type { Bloco } from '../../../shared/blocos'
import type { EstadoTela, Posicao, Quadro, Repo, TipoQuadro } from '../../../shared/model'
import { ultimoQuadro } from './alvos'
import { pedirAviso } from './foco'
import { TIPO_ARRASTE_CONTA } from './nos'
import type { NoLousa } from './nos'
import { useCriarSite } from './sites/useCriarSite'

/** Tamanho do quadro novo (igual ao do main): o "Novo quadro em <pasta>" do Ctrl+K centraliza o quadro na vista. */
const METADE_QUADRO = { x: 320, y: 210 }
const METADE_JANELA = { x: 170, y: 200 }

export interface PedidoNovo {
  perfilId?: string
  /** Ctrl+K "Novo quadro em <pasta>" (T12.1): a pasta ja vem marcada. */
  repoId?: string
  /** Onde a janelinha aparece (pixels da tela). */
  tela: Posicao
  /** Onde o quadro nasce (coordenadas da lousa). */
  lousa: Posicao
  /** "Abrir agente" de um bloco (T40.4): o main liga o bloco ao agente novo e manda a tarefa. */
  blocoOrigem?: string
}

/** Quadro novo na lousa; a conta dele vira a sugestao da pasta, e a copia separada (D18) entra na lista. */
export function comQuadroNovo(e: EstadoTela, quadro: Quadro, copia: Repo | null): EstadoTela {
  const repos = e.repos.map((r) => (r.id === quadro.repoId ? { ...r, perfilPadraoId: quadro.perfilId } : r))
  return { ...e, quadros: [...e.quadros, quadro], repos: copia ? [...repos, copia] : repos }
}

/** "Abrir agente" de um bloco (T40.4): a janela ao lado dele, com a conta e a pasta do ultimo agente usado (se ainda
 * existe; senao a janela sugere como sempre). A janela sempre aparece: a conta nunca e marcada sem o usuario ver. */
function pedidoDoBloco(fluxo: ReactFlowInstance<NoLousa> | null, bloco: Bloco): PedidoNovo {
  const { x, y, largura } = bloco.caixa
  const tela = fluxo?.flowToScreenPosition({ x: x + largura + 16, y }) ?? { x: 600, y: 400 }
  const ultimo = ultimoQuadro()
  const no = ultimo ? fluxo?.getNode(ultimo) : undefined
  const agente = no?.type === 'quadro' && no.data.quadro.tipo === 'agente' ? no.data.quadro : null
  const conta = agente ? { perfilId: agente.perfilId, repoId: agente.repoId } : {}
  return { ...conta, tela, lousa: { x: x + largura + 80, y }, blocoOrigem: bloco.id }
}

interface Opcoes {
  instancia: RefObject<ReactFlowInstance<NoLousa> | null>
  area: RefObject<HTMLDivElement | null>
  setEstado: Dispatch<SetStateAction<EstadoTela | null>>
}

/**
 * As portas para o "Novo quadro" (T5.3, D14): duplo clique no vazio, soltar uma conta arrastada da
 * barra e "Novo quadro em <pasta>" do Ctrl+K. Todas abrem a mesma janelinha. O botao "+ Novo quadro"
 * saiu na A35 (D75).
 */
export function useNovoQuadro({ instancia, area, setEstado }: Opcoes) {
  const [novo, setNovo] = useState<PedidoNovo | null>(null)

  const naLousa = useCallback(
    (tela: Posicao): Posicao => instancia.current?.screenToFlowPosition(tela) ?? tela,
    [instancia],
  )

  /** Ctrl+K "Novo quadro em <pasta>": sem conta marcada, a janelinha sugere a ultima usada na pasta. */
  const abrirNoCentro = useCallback(
    (perfilId?: string, repoId?: string) => {
      const r = area.current?.getBoundingClientRect()
      const centro = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 600, y: 400 }
      const lousa = naLousa(centro)
      setNovo({
        perfilId,
        repoId,
        tela: { x: centro.x - METADE_JANELA.x, y: centro.y - METADE_JANELA.y },
        lousa: { x: lousa.x - METADE_QUADRO.x, y: lousa.y - METADE_QUADRO.y },
      })
    },
    [area, naLousa],
  )

  const abrirDoBloco = useCallback((bloco: Bloco) => setNovo(pedidoDoBloco(instancia.current, bloco)), [instancia])

  const aoDuploClique = useCallback(
    (e: React.MouseEvent) => {
      const alvo = e.target as Element
      if (!alvo.closest('.react-flow__pane') || alvo.closest('.react-flow__node')) return
      const tela = { x: e.clientX, y: e.clientY }
      setNovo({ tela, lousa: naLousa(tela) })
    },
    [naLousa],
  )

  const aoArrastarPorCima = useCallback((e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes(TIPO_ARRASTE_CONTA)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
  }, [])

  const aoSoltar = useCallback(
    (e: React.DragEvent) => {
      const perfilId = e.dataTransfer.getData(TIPO_ARRASTE_CONTA)
      if (!perfilId) return
      e.preventDefault()
      const tela = { x: e.clientX, y: e.clientY }
      setNovo({ perfilId, tela, lousa: naLousa(tela) })
    },
    [naLousa],
  )

  // separado: o main cria a copia (D18) e o quadro nasce nela; `repo` e a pasta nova. Livre (D65): o
  // main acha a pasta livre da conta, que entra na lista se ainda nao estava.
  const entrou = useCallback(
    async (pedir: (posicao: Posicao) => Promise<{ quadro: Quadro; repo: Repo | null; aviso?: string }>) => {
      if (!novo) return
      const { quadro, repo, aviso } = await pedir(novo.lousa)
      setEstado((e) => e && comQuadroNovo(e, quadro, repo && !e.repos.some((r) => r.id === repo.id) ? repo : null))
      setNovo(null)
      if (aviso) pedirAviso(aviso)
    },
    [novo, setEstado],
  )
  const criar = (repoId: string, tipo: TipoQuadro, perfilId: string, { separado = false, kanban = false } = {}) =>
    entrou((posicao) => window.lousa.quadros.criar(repoId, tipo, perfilId, { posicao, separado, kanban, blocoOrigem: novo?.blocoOrigem }))
  const criarLivre = (tipo: TipoQuadro, perfilId: string, { kanban = false } = {}) =>
    entrou((posicao) => window.lousa.quadros.criarLivre(tipo, perfilId, { posicao, kanban, blocoOrigem: novo?.blocoOrigem }))

  const criarSite = useCriarSite(novo, setEstado, () => setNovo(null))

  const pastaNova = useCallback(
    (repo: Repo) =>
      setEstado((e) => (e && !e.repos.some((r) => r.id === repo.id) ? { ...e, repos: [...e.repos, repo] } : e)),
    [setEstado],
  )

  return {
    novo,
    cancelar: () => setNovo(null),
    abrirNoCentro,
    abrirDoBloco,
    aoDuploClique,
    aoArrastarPorCima,
    aoSoltar,
    criar,
    criarLivre,
    criarSite,
    pastaNova,
  }
}
