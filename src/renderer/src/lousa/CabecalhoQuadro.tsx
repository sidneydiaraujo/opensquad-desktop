import type { Perfil, PerfilComConta, Quadro, Repo } from '../../../shared/model'
import { AnelContexto } from './AnelContexto'
import { seloDoAviso } from './atencao'
import { BotaoAoLado } from './BotaoAoLado'
import { BotaoFechar } from './BotaoFechar'
import { BotaoPrint } from './BotaoPrint'
import { CelularDoQuadro } from './CelularDoQuadro'
import { ContaDoQuadro } from './ContaDoQuadro'
import { KanbanDoQuadro } from './KanbanDoQuadro'
import { ModeloDoQuadro } from './ModeloDoQuadro'
import type { AcoesLousa } from './nos'
import { PapelDoQuadro } from './PapelDoQuadro'
import { SinalPastaAmpla } from './PastaAmpla'
import { useAtencao } from './useAtencao'

/** "esperando você", "terminou"... no cabecalho (T8.2); a frase do Claude aparece ao parar o mouse. */
function SeloAgente({ quadroId }: { quadroId: string }): React.JSX.Element | null {
  const aviso = useAtencao(quadroId)?.aviso
  const selo = aviso ? seloDoAviso(aviso) : null
  if (!selo) return null
  return (
    <span className={`selo-agente ${selo.classe}`} title={aviso?.mensagem}>
      {selo.texto}
    </span>
  )
}

/**
 * So no agente com o terminal aberto: modelo e esforco (T19.2, so Claude), anel de contexto
 * (T18.1) e 📎 colar print (T16.1).
 */
function ExtrasAgente(p: { quadro: Quadro; perfil: Perfil | undefined; acoes: AcoesLousa }): React.JSX.Element {
  const { quadro, perfil } = p
  return (
    <>
      {perfil?.provedor === 'claude' && <ModeloDoQuadro quadro={quadro} />}
      {perfil?.provedor === 'claude' && <KanbanDoQuadro quadro={quadro} aoLigar={p.acoes.ligarKanban} />}
      {perfil?.provedor === 'claude' && <CelularDoQuadro quadro={quadro} aoLigar={p.acoes.ligarCelular} />}
      <AnelContexto quadroId={quadro.id} />
      <BotaoPrint quadroId={quadro.id} />
    </>
  )
}

/** "terminal" no terminal comum; no agente, o papel: nome no time (T29.1) e nos cards do kanban (D52). */
function EtiquetaDoQuadro(p: { quadro: Quadro; acoes: AcoesLousa }): React.JSX.Element {
  const { quadro, acoes } = p
  if (quadro.tipo === 'terminal') return <span className="etiqueta">terminal</span>
  return <PapelDoQuadro papel={quadro.papel} aoSalvar={(papel) => acoes.definirPapel(quadro.id, papel)} />
}

/** O nome da pasta no cabecalho; no agente aberto na pasta do usuario, o ⚠ (R2.10). */
function PastaDoQuadro(p: { repo: Repo; projeto: Repo | null; rotulo: string; agente: boolean }): React.JSX.Element {
  const { repo, projeto } = p
  const pasta = repo.copia ? `${repo.caminho}\nCópia separada · branch ${repo.copia.branch}` : repo.caminho
  // D65: o projeto achado sozinho; o terminal segue na pasta onde abriu
  const titulo = projeto ? `Projeto: ${projeto.caminho}\nAberto em ${pasta}` : pasta
  return (
    <span className="quadro-pasta" title={titulo}>
      <span aria-hidden="true">{projeto ? '✦' : '📁'}</span> {p.rotulo}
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
  contas: PerfilComConta[]
  acoes: AcoesLousa
  /** O terminal encerrado ou hibernado esconde os extras do agente (T16.1). */
  encerrado: boolean
  /** Abre a janela de juntar a copia separada (so aparece em quadro de copia). */
  aoJuntar(): void
}

/**
 * O cabecalho do quadro (arrastar o quadro, conta, extras do agente, ampliar e fechar). Sem duplo
 * clique para ampliar (A2, 20/10): clicar duas vezes no cabecalho para escolher ou arrastar o
 * quadro ampliava sem querer; ampliar e so no ⤢.
 */
export function CabecalhoQuadro(p: PropsCabecalho): React.JSX.Element {
  const { quadro, perfil, repo, rotulo, acoes } = p
  return (
    <header className="cabecalho-quadro" title="Ctrl+clique seleciona vários (para mandar a mesma mensagem)">
      <PastaDoQuadro repo={repo} projeto={p.projeto} rotulo={rotulo} agente={quadro.tipo === 'agente'} />
      <EtiquetaDoQuadro quadro={quadro} acoes={acoes} />
      <SeloAgente quadroId={quadro.id} />
      {quadro.tipo === 'agente' && !p.encerrado && <ExtrasAgente quadro={quadro} perfil={perfil} acoes={acoes} />}
      <ContaDoQuadro
        perfil={perfil}
        contas={p.contas}
        tipo={quadro.tipo}
        aoTrocar={(perfilId) => acoes.trocarConta(quadro.id, perfilId)}
      />
      {repo.copia && (
        <button
          className="botao-pequeno botao-juntar nodrag"
          title={`Juntar o trabalho da branch ${repo.copia.branch} na pasta original`}
          onClick={p.aoJuntar}
        >
          Juntar
        </button>
      )}
      <BotaoAoLado rotulo={rotulo} aoAbrir={(tipo) => acoes.abrirAoLado(quadro, tipo)} />
      <button
        className="botao-ampliar botao-acao botao-acao-ampliar nodrag"
        title="Ampliar na tela (de novo para voltar)"
        aria-label={`Ampliar ${rotulo}`}
        onClick={() => acoes.ampliar(quadro.id)}
      >
        ⤢
      </button>
      <BotaoFechar rotulo={rotulo} aoFechar={() => acoes.removerQuadro(quadro.id)} />
    </header>
  )
}
