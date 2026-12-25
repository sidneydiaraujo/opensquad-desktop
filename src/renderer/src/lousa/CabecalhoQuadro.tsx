import type { Perfil, PerfilComConta, Quadro, Repo } from '../../../shared/model'
import { Icone } from '../componentes/Icone'
import { BotaoAoLado } from './BotaoAoLado'
import { BotaoDormir } from './BotaoDormir'
import { BotaoFechar } from './BotaoFechar'
import { BotaoPrint } from './BotaoPrint'
import { CelularDoQuadro } from './CelularDoQuadro'
import { KanbanDoQuadro, type BotaoKanban } from './KanbanDoQuadro'
import type { AcoesLousa } from './nos'
import { PapelDoQuadro } from './PapelDoQuadro'
import { SinalPastaAmpla } from './PastaAmpla'

/**
 * So no agente com o terminal aberto: kanban (Claude e Codex, A24 e T48.7), celular (so Claude, A33) e colar print
 * (T16.1).
 * Modelo e anel de contexto moram na faixa de estado (FaixaEstado).
 */
function ExtrasAgente(p: { quadro: Quadro; perfil: Perfil | undefined; acoes: AcoesLousa; kanban: BotaoKanban }): React.JSX.Element {
  const { quadro, perfil } = p
  return (
    <>
      {perfil && <KanbanDoQuadro {...p.kanban} />}
      {perfil?.provedor === 'claude' && <CelularDoQuadro quadro={quadro} aoLigar={p.acoes.ligarCelular} />}
      <BotaoPrint quadroId={quadro.id} />
    </>
  )
}

/** O que a dica da pasta diz: o caminho, a copia separada e, achado sozinho, o projeto em que o agente mexe (D65). */
function dicaDaPasta(repo: Repo, projeto: Repo | null): string {
  const pasta = repo.copia ? `${repo.caminho}\nCópia separada · branch ${repo.copia.branch}` : repo.caminho
  return projeto ? `Projeto: ${projeto.caminho}\nAberto em ${pasta}` : pasta
}

interface PropsLocal {
  repo: Repo
  projeto: Repo | null
  rotulo: string
  /** true = o texto e o titulo do quadro (terminal comum: o titulo e o nome da pasta). */
  comoTitulo?: boolean
  agente: boolean
}

/**
 * Onde o quadro trabalha, na linha de baixo do cabecalho: o ramo (quadro de copia separada), a pasta com o
 * icone, ou o projeto achado sozinho (✦, D65). No agente aberto na pasta do usuario, o ⚠ (R2.10).
 */
function LocalDoQuadro(p: PropsLocal): React.JSX.Element {
  const { repo, projeto } = p
  const classe = `quadro-pasta${p.comoTitulo ? ' qh-titulo' : ''}`
  const dica = dicaDaPasta(repo, projeto)
  if (repo.copia && !p.comoTitulo) {
    return (
      <span className={classe} title={dica}>
        <Icone nome="ramo" tamanho={13} />
        ramo {repo.copia.branch}
      </span>
    )
  }
  return (
    <span className={classe} title={dica}>
      {!p.comoTitulo &&
        (projeto ? (
          <span aria-hidden="true">✦</span>
        ) : (
          <Icone nome="pasta" tamanho={13} />
        ))}{' '}
      {p.rotulo}
      <SinalPastaAmpla repoId={p.agente ? repo.id : null} />
    </span>
  )
}

interface PropsCabecalho {
  quadro: Quadro
  perfil: PerfilComConta | undefined
  repo: Repo
  /** O projeto em que o agente mexe, achado sozinho (D65); null = a propria pasta. */
  projeto: Repo | null
  rotulo: string
  acoes: AcoesLousa
  /** O terminal encerrado ou hibernado esconde os extras do agente (T16.1). */
  encerrado: boolean
  /** Abre a janela de juntar a copia separada (so aparece em quadro de copia). */
  aoJuntar(): void
  /** O botao do kanban ao vivo (abre e fecha a etiqueta, que mora no no do quadro). */
  kanban: BotaoKanban
}

/** Titulo grande, e embaixo o papel (agente) ou "terminal", e o lugar onde o quadro trabalha. */
function Nome(p: PropsCabecalho): React.JSX.Element {
  const { quadro, repo, rotulo, acoes } = p
  if (quadro.tipo === 'terminal') {
    return (
      <div className="qh-nome">
        <LocalDoQuadro repo={repo} projeto={p.projeto} rotulo={rotulo} agente={false} comoTitulo />
        <span className="qh-sub">
          <span className="etiqueta">terminal</span>
          {repo.copia && (
            <span className="quadro-ramo">
              <Icone nome="ramo" tamanho={13} />
              ramo {repo.copia.branch}
            </span>
          )}
        </span>
      </div>
    )
  }
  return (
    <div className="qh-nome">
      <b className="qh-titulo" title={quadro.titulo}>
        {quadro.titulo}
      </b>
      <span className="qh-sub">
        <PapelDoQuadro papel={quadro.papel} aoSalvar={(papel) => acoes.definirPapel(quadro.id, papel)} />
        <LocalDoQuadro repo={repo} projeto={p.projeto} rotulo={rotulo} agente />
      </span>
    </div>
  )
}

/**
 * O cabecalho do quadro (arrastar o quadro, titulo, papel e pasta, e os botoes em icone). A conta e a aba que
 * sai por cima do quadro (ContaDoQuadro) e o estado e a faixa logo abaixo (FaixaEstado). Sem duplo clique para
 * ampliar (A2, 20/10): clicar duas vezes no cabecalho para escolher ou arrastar o quadro ampliava sem querer;
 * ampliar e so no botao.
 */
export function CabecalhoQuadro(p: PropsCabecalho): React.JSX.Element {
  const { quadro, perfil, repo, rotulo, acoes } = p
  return (
    <header className="cabecalho-quadro" title="Ctrl+clique seleciona vários (para mandar a mesma mensagem)">
      <Nome {...p} />
      <div className="qh-acoes">
        {quadro.tipo === 'agente' && !p.encerrado && <ExtrasAgente quadro={quadro} perfil={perfil} acoes={acoes} kanban={p.kanban} />}
        {!p.encerrado && <BotaoDormir quadro={quadro} rotulo={rotulo} />}
        {repo.copia && (
          <button
            className="botao-juntar botao-acao nodrag"
            title={`Juntar o trabalho da branch ${repo.copia.branch} na pasta original`}
            aria-label="Juntar o ramo"
            onClick={p.aoJuntar}
          >
            <Icone nome="juntar" tamanho={16} />
          </button>
        )}
        <BotaoAoLado rotulo={rotulo} aoAbrir={(tipo) => acoes.abrirAoLado(quadro, tipo)} />
        <button
          className="botao-ampliar botao-acao botao-acao-ampliar nodrag"
          title="Ampliar na tela (de novo para voltar)"
          aria-label={`Ampliar ${rotulo}`}
          onClick={() => acoes.ampliar(quadro.id)}
        >
          <Icone nome="max" tamanho={16} />
        </button>
        <BotaoFechar rotulo={rotulo} aoFechar={() => acoes.removerQuadro(quadro.id)} />
      </div>
    </header>
  )
}
