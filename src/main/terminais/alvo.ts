// Transforma o que a tela pede ("login da conta X", "o quadro q1") em pasta,
// conta e comando. Quem decide e o main (D7): a tela so manda ids.
import { ehClaude, temLogin, type AlvoTerminal, type Perfil, type Quadro, type Repo } from '../../shared/model'
import { caminhoServe } from '../agentes/ponte'
import { dentroDe } from '../compartilhado/validar'
import { REGRA_BLOCOS } from '../mcp/blocos/definicoes'
import { REGRA_COLEGAS } from '../mcp/ferramentas'
import { comandoAgente, shellLogin, type ExtrasAgente } from './comandos'

export interface AlvoResolvido {
  terminalId: string
  cwd: string
  perfil: Perfil
  comandoInicial?: string
  /** Outro shell no lugar do PowerShell interativo (o login roda como -Command). */
  shell?: { arquivo: string; args: string[] }
}

export interface DepsAlvo {
  home: string
  obterPerfil(id: string): Perfil
  obterQuadro(id: string): Quadro // lanca 'Quadro não encontrado'
  obterRepo(id: string): Repo
  /** A conversa do quadro ja esta gravada na pasta desta conta? */
  existeSessao(configDir: string, sessaoId: string): boolean
  /** Grava o settings da linha de status do agente (T17.2) e devolve o caminho; null = sem painel. */
  settingsDoAgente?(quadroId: string, somenteLeitura?: string[]): string | null
  /** Garante o KANBAN.md do projeto (D52) e devolve a regra para o agente; null = sem kanban. */
  kanbanDoQuadro?(quadro: Quadro): string | null
  /** Grava o `--mcp-config` do agente (A19) e devolve o caminho; null = sem a ferramenta. */
  mcpDoQuadro?(quadroId: string): string | null
}

/** So o agente Claude ganha a linha de status e a regra do kanban: Codex e OpenCode nao tem as opcoes. */
function comandoDoQuadro(quadro: Quadro, perfil: Perfil, deps: DepsAlvo): string | undefined {
  if (quadro.tipo !== 'agente') return undefined
  const sessao = quadro.sessaoId
    ? { id: quadro.sessaoId, existe: deps.existeSessao(perfil.configDir, quadro.sessaoId) }
    : undefined
  // todo agente garante o kanban do projeto; so o Claude recebe a regra (Codex e OpenCode nao tem a opcao)
  const regra = deps.kanbanDoQuadro?.(quadro) ?? null
  const repo = deps.obterRepo(quadro.repoId)
  const doClaude = ehClaude(perfil.provedor) ? arquivosDoClaude(quadro.id, regra, deps, compartilhadoPara(perfil, repo.caminho)) : {}
  const celular = quadro.celular ? { celular: `${repo.nome} · ${quadro.papel || quadro.titulo}` } : {}
  return comandoAgente(perfil.provedor, sessao, { ...doClaude, ...celular, modelo: quadro.modelo, esforco: quadro.esforco })
}

/**
 * D68: o repositorio compartilhado da conta entra so para leitura nos agentes dela. Aberto na propria
 * pasta compartilhada, o agente edita normalmente (o Sidney envia pelo botao). Sem repositorio, null.
 */
export function compartilhadoPara(perfil: Perfil, cwd: string): string | null {
  const pasta = perfil.compartilhado?.pasta
  if (!pasta || dentroDe(cwd, pasta) || !caminhoServe(pasta)) return null
  return pasta
}

/** O que o agente fica sabendo da pasta compartilhada: consultar sim, editar e enviar nao. */
export const regraCompartilhado = (pasta: string): string =>
  `A pasta ${pasta} é o repositório compartilhado da conta (skills e informações para todos): consulte quando precisar, só para leitura. Não edite, não faça commit nem push nela; quem envia é o usuário, pelo Mãozinha.`

/** Linha de status, ferramenta de colegas (A19), regra do kanban e a pasta compartilhada (D68). */
function arquivosDoClaude(
  quadroId: string,
  regra: string | null,
  deps: DepsAlvo,
  compartilhado: string | null,
): Pick<ExtrasAgente, 'settings' | 'mcp' | 'regra' | 'pastasExtras'> {
  const mcp = deps.mcpDoQuadro?.(quadroId) ?? undefined
  // com a ferramenta, o agente fica sabendo que colegas nascem por ela, nao pelos subagentes (A19)
  const regras = [regra, mcp ? `${REGRA_COLEGAS} ${REGRA_BLOCOS}` : null, compartilhado ? regraCompartilhado(compartilhado) : null].filter(Boolean).join(' ')
  return {
    settings: deps.settingsDoAgente?.(quadroId, compartilhado ? [compartilhado] : []) ?? undefined,
    mcp,
    regra: regras || undefined,
    ...(compartilhado ? { pastasExtras: [compartilhado] } : {}),
  }
}

export function resolverAlvo(alvo: AlvoTerminal, deps: DepsAlvo): AlvoResolvido {
  if (alvo.tipo === 'login') {
    const perfil = deps.obterPerfil(alvo.perfilId)
    // a tela nem oferece o login do OpenCode; se um pedido chegar assim mesmo, o main recusa (D92)
    if (!temLogin(perfil.provedor)) throw new Error('Esta conta não tem login')
    return {
      terminalId: `login:${alvo.perfilId}`,
      cwd: deps.home,
      perfil,
      shell: shellLogin(perfil.provedor),
    }
  }
  // Pasta vem do repo e conta vem do quadro, ambos salvos no main: nunca da tela.
  const quadro = deps.obterQuadro(alvo.quadroId)
  const perfil = deps.obterPerfil(quadro.perfilId)
  return {
    terminalId: quadro.id,
    cwd: deps.obterRepo(quadro.repoId).caminho,
    perfil,
    comandoInicial: comandoDoQuadro(quadro, perfil, deps),
  }
}
