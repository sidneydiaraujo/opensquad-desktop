import { useEffect, useState } from 'react'
import type { PerfilComConta, Quadro, QuadroSite, Repo, SiteId, TipoQuadro } from '../../../shared/model'
import { CabecaNovo, RodapeNovo } from './BotoesNovo'
import { sugerirSeparado } from './copia'
import { AbasNovo, type AbaNovo } from './NovoAbas'
import { CartoesConta } from './NovoConta'
import { PastaNovo } from './NovoPasta'
import { PassoNovo } from './NovoPasso'
import { estadoDoPasso, iaDaConta } from './NovoRegras'
import { NovoSite } from './NovoSite'
import { TipoNovo } from './NovoTipo'
import { useEscolhaSite } from './sites/useEscolhaSite'

interface Props {
  perfis: PerfilComConta[]
  repos: Repo[]
  /** Quadros abertos: pasta que ja tem quadro sugere a copia separada (D18). */
  quadros: Quadro[]
  /** Veio de arrastar o cartao da conta: ja vem marcada. */
  perfilInicial?: string
  /** Veio do Ctrl+K "Novo quadro em <pasta>" (T12.1): ja vem marcada. */
  repoInicial?: string
  /** "Abrir agente" de um bloco (T40.4): so agente; a conta fica a vista para o usuario conferir. */
  doBloco?: boolean
  /** Onde o pedido nasceu, em pixels da tela. Desde o pedido 7 a janela abre no centro e nao usa isto. */
  tela: { x: number; y: number }
  aoCriar(repoId: string, tipo: TipoQuadro, perfilId: string, opcoes: { separado: boolean; kanban: boolean }): Promise<void>
  /** Quadro livre (D65): na pasta livre da conta, que o main acha. */
  aoCriarLivre(tipo: TipoQuadro, perfilId: string, opcoes: { kanban: boolean }): Promise<void>
  /** Quadros de site ja na lousa: os apelidos deles viram os chips do login. */
  sites: QuadroSite[]
  /** Chat de IA (D91): um site num quadro da lousa, com o apelido do login. */
  aoCriarSite(qual: SiteId, apelido: string): Promise<void>
  aoNovaPasta(repo: Repo): void
  aoTirarPasta(repoId: string): Promise<void>
  aoCancelar(): void
}

/** Pasta onde esta conta trabalhou por ultimo; senao a pasta mais recente. */
function pastaSugerida(repos: Repo[], perfilId: string): string | null {
  const daConta = [...repos].reverse().find((r) => r.perfilPadraoId === perfilId)
  return daConta?.id ?? repos[repos.length - 1]?.id ?? null
}

/**
 * As pastas livres das contas (D65), lidas na hora: a conta pode ter ganhado uma na engrenagem depois
 * que a lousa carregou.
 */
function usePastasLivres(): ReadonlyMap<string, string> {
  const [pastas, setPastas] = useState<ReadonlyMap<string, string>>(new Map())
  useEffect(() => {
    let valendo = true
    window.lousa.perfis
      .listar()
      .then((ps) => valendo && setPastas(new Map(ps.flatMap((p) => (p.pastaLivre ? [[p.id, p.pastaLivre] as const] : [])))))
      .catch(() => undefined)
    return () => {
      valendo = false
    }
  }, [])
  return pastas
}

/**
 * Kanban (A22): null = segue o projeto (marcada se ele ja tem um); trocar de pasta volta para isso.
 * Livre: o kanban nasce no projeto que o agente achar (D52), so se marcar.
 */
function useEscolhaKanban(repoId: string | null, livre: boolean) {
  const [escolhido, setKanban] = useState<boolean | null>(null)
  const kanbanExiste = useKanbanDaPasta(repoId)
  return { kanban: escolhido ?? (!livre && kanbanExiste), kanbanExiste, setKanban }
}

/** Livre (D65): a conta tem pasta livre; marcada de saida, a menos que a pasta tenha sido pedida. */
function useLivre(perfilId: string, pastaPedida: boolean) {
  const pastaLivre = usePastasLivres().get(perfilId) ?? null
  const [escolhido, setLivre] = useState<boolean | null>(pastaPedida ? false : null)
  return { livre: pastaLivre !== null && (escolhido ?? true), pastaLivre, setLivre }
}

/** A pasta marcada aceita copia separada? Enquanto o main nao respondeu, sim (como antes). */
function useAceitaCopia(repoId: string | null): boolean {
  const [resposta, setResposta] = useState<{ repoId: string; sim: boolean } | null>(null)
  useEffect(() => {
    if (!repoId) return
    let valendo = true
    window.lousa.copias
      .aceita(repoId)
      .then((sim) => valendo && setResposta({ repoId, sim }))
      .catch(() => valendo && setResposta({ repoId, sim: true }))
    return () => {
      valendo = false
    }
  }, [repoId])
  return resposta?.repoId !== repoId || resposta.sim
}

/** O projeto da pasta marcada ja tem kanban? (o main procura; a tela so manda o id) */
function useKanbanDaPasta(repoId: string | null): boolean {
  const [existe, setExiste] = useState<{ repoId: string; sim: boolean } | null>(null)
  useEffect(() => {
    if (!repoId) return
    let valendo = true
    window.lousa.repos
      .temKanban(repoId)
      .then((sim) => valendo && setExiste({ repoId, sim }))
      .catch(() => valendo && setExiste({ repoId, sim: false }))
    return () => {
      valendo = false
    }
  }, [repoId])
  return existe?.repoId === repoId && existe.sim
}

/** Conta, pasta e copia marcadas na janelinha, com as sugestoes de cada uma. */
function useEscolhas({ perfis, repos, quadros, perfilInicial, repoInicial }: Props) {
  const inicial = repos.find((r) => r.id === repoInicial)
  // Sem conta marcada: a ultima usada na pasta pedida, ou na pasta mais recente.
  const [perfilId, setPerfilId] = useState(
    perfilInicial ?? (inicial ?? repos[repos.length - 1])?.perfilPadraoId ?? perfis[0]?.id ?? '',
  )
  const [escolhida, setRepoId] = useState<string | null>(() => inicial?.id ?? pastaSugerida(repos, perfilId))
  // A pasta marcada pode ter sido tirada da lista: volta para a sugerida.
  const repoId = repos.some((r) => r.id === escolhida) ? escolhida : pastaSugerida(repos, perfilId)
  // null = segue a sugestao da pasta marcada; trocar de pasta volta para a sugestao
  const [separadoEscolhido, setSeparado] = useState<boolean | null>(null)
  const aceitaCopia = useAceitaCopia(repoId)
  const sugerida = aceitaCopia && sugerirSeparado(quadros, repoId)
  const { livre, pastaLivre, setLivre } = useLivre(perfilId, !!repoInicial)
  const { kanban, kanbanExiste, setKanban } = useEscolhaKanban(repoId, livre)
  const marcarPasta = (id: string): void => {
    setLivre(false)
    setRepoId(id)
    setSeparado(null)
    setKanban(null)
  }
  return {
    perfilId,
    setPerfilId,
    repoId,
    marcarPasta,
    sugerida,
    separado: aceitaCopia && !!(separadoEscolhido ?? sugerida),
    aceitaCopia,
    setSeparado,
    kanban,
    kanbanExiste,
    setKanban,
    livre,
    pastaLivre,
    /** Tem onde abrir: a pasta marcada ou o livre. */
    temDestino: livre || repoId !== null,
    marcarLivre: () => {
      setLivre(true)
      setKanban(null)
    },
  }
}

type Escolhas = ReturnType<typeof useEscolhas>

/** Esc cancela; Enter abre (menos quando o foco esta num botao: ali o Enter e dele). */
function useTeclasNovo(aoCancelar: () => void, abrir: () => void): void {
  useEffect(() => {
    const tecla = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') aoCancelar()
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) abrir()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })
}

interface PassosProps {
  props: Props
  escolhas: Escolhas
  passo: number
  tipo: TipoQuadro
  aoTipo(t: TipoQuadro): void
  aoPasso(n: number): void
  aoErro(e: unknown): void
  aoOutraPasta(): void
}

/** Os tres passos: conta, pasta e tipo. O passo "da vez" anda conforme o usuario escolhe. */
function PassosNovo({ props, escolhas, passo, tipo, aoTipo, aoPasso, aoErro, aoOutraPasta }: PassosProps): React.JSX.Element {
  const { repoId, marcarPasta } = escolhas
  const doPerfil = props.perfis.find((p) => p.id === escolhas.perfilId)
  const caminho = escolhas.livre ? escolhas.pastaLivre : (props.repos.find((r) => r.id === repoId)?.caminho ?? null)
  return (
    <>
      <PassoNovo n={1} estado={estadoDoPasso(1, passo)} titulo="Conta">
        <CartoesConta
          perfis={props.perfis}
          marcada={escolhas.perfilId}
          aoMarcar={(id) => {
            escolhas.setPerfilId(id)
            aoPasso(2)
          }}
        />
      </PassoNovo>
      <PassoNovo n={2} estado={estadoDoPasso(2, passo)} titulo="Pasta">
        <PastaNovo
          repos={props.repos}
          repoId={repoId}
          caminho={caminho}
          livre={escolhas.livre}
          pastaLivre={escolhas.pastaLivre}
          aoMarcarPasta={(id) => {
            marcarPasta(id)
            aoPasso(3)
          }}
          aoMarcarLivre={() => {
            escolhas.marcarLivre()
            aoPasso(3)
          }}
          aoTirar={(id) => props.aoTirarPasta(id).catch(aoErro)}
          aoOutraPasta={aoOutraPasta}
        />
      </PassoNovo>
      <PassoNovo n={3} estado={estadoDoPasso(3, passo)} titulo="Tipo">
        <TipoNovo
          doBloco={props.doBloco}
          ia={iaDaConta(doPerfil?.provedor)}
          tipo={tipo}
          aoTipo={aoTipo}
          ramo={
            repoId && !escolhas.livre
              ? { marcado: escolhas.separado, sugerido: escolhas.sugerida, aceita: escolhas.aceitaCopia, aoMudar: escolhas.setSeparado }
              : null
          }
          kanban={
            escolhas.temDestino
              ? { marcado: escolhas.kanban, existe: !escolhas.livre && escolhas.kanbanExiste, aoMudar: escolhas.setKanban }
              : null
          }
        />
      </PassoNovo>
    </>
  )
}

/**
 * "Novo quadro" (T5.3, D14): conta + pasta no mesmo gesto. Unica forma de abrir um quadro;
 * chega pelo duplo clique na lousa, arrastando o cartao da conta ou pelo Ctrl+K (sem botao desde a A35).
 * Pedido 7: janela no centro, em tres passos (conta, pasta, tipo) e um so botao "Abrir quadro".
 */
export function NovoQuadro(props: Props): React.JSX.Element {
  const { aoCriar, aoNovaPasta, aoCancelar } = props
  const escolhas = useEscolhas(props)
  const { perfilId, repoId, separado } = escolhas
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  // Agente ou terminal (do bloco: so agente). O passo "da vez" comeca na pasta: a conta ja vem marcada.
  const [tipoEscolhido, setTipo] = useState<TipoQuadro>('agente')
  const [passo, setPasso] = useState(2)
  // Terminal de IA (o de sempre) ou Chat de IA (um site, D91); do bloco so ha a primeira, sem abas
  const [aba, setAba] = useState<AbaNovo>('terminal')
  const tipo: TipoQuadro = props.doBloco ? 'agente' : tipoEscolhido
  const mostrarErro = (e: unknown): void => setErro(e instanceof Error ? e.message : String(e))

  const chat = !props.doBloco && aba === 'chat'
  const escolhaSite = useEscolhaSite(props.sites)

  async function abrir(): Promise<void> {
    if (ocupado || (chat ? !escolhaSite.pronto : !escolhas.temDestino)) return
    setOcupado(true)
    setErro(null)
    try {
      if (chat && escolhaSite.qual) await props.aoCriarSite(escolhaSite.qual, escolhaSite.apelido)
      else
        await (escolhas.livre || !repoId
          ? props.aoCriarLivre(tipo, perfilId, { kanban: escolhas.kanban })
          : aoCriar(repoId, tipo, perfilId, { separado, kanban: escolhas.kanban }))
    } catch (e) {
      mostrarErro(e)
      setOcupado(false)
    }
  }

  async function outraPasta(): Promise<void> {
    setErro(null)
    try {
      const escolha = await window.lousa.repos.escolherPasta()
      if (!escolha) return
      const conta = props.perfilInicial ?? escolha.sugestaoPerfilId ?? perfilId
      const repo = await window.lousa.repos.adicionar(escolha.ficha, conta)
      aoNovaPasta(repo)
      escolhas.setPerfilId(conta)
      escolhas.marcarPasta(repo.id)
      setPasso(3)
    } catch (e) {
      mostrarErro(e)
    }
  }

  useTeclasNovo(aoCancelar, () => void abrir())

  return (
    <>
      <div className="novo-fundo" onMouseDown={aoCancelar} />
      <div className="novo-quadro" role="dialog" aria-modal="true" aria-label="Novo quadro">
        <CabecaNovo doBloco={props.doBloco} aoFechar={aoCancelar} />
        {!props.doBloco && <AbasNovo aba={aba} aoMudar={setAba} />}
        {chat ? (
          <NovoSite escolha={escolhaSite} sites={props.sites} />
        ) : (
          <PassosNovo
            props={props}
            escolhas={escolhas}
            passo={passo}
            tipo={tipo}
            aoTipo={setTipo}
            aoPasso={setPasso}
            aoErro={mostrarErro}
            aoOutraPasta={() => void outraPasta()}
          />
        )}
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
        <RodapeNovo
          desligado={ocupado || (chat ? !escolhaSite.pronto : !escolhas.temDestino)}
          doBloco={props.doBloco}
          rotuloAbrir={chat ? 'Abrir chat' : undefined}
          aoCancelar={aoCancelar}
          aoAbrir={() => void abrir()}
        />
      </div>
    </>
  )
}
