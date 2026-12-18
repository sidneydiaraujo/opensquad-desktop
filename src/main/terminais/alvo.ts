// Transforma o que a tela pede ("login da conta X", "o quadro q1") em pasta,
// conta e comando. Quem decide e o main (D7): a tela so manda ids.
import { ehClaude, type AlvoTerminal, type Perfil, type Quadro, type Repo } from '../../shared/model'
import { caminhoServe } from '../agentes/ponte'
import { dentroDe } from '../compartilhado/validar'
import { LEMBRETE_DO_KANBAN } from '../kanban/kanban'
import { REGRA_BLOCOS } from '../mcp/blocos/definicoes'
import { REGRA_COLEGAS } from '../mcp/ferramentas'
import { PRAZO_CHAMADA_MS } from '../mcp/servidor'
import { VARIAVEL_CHAVE_MCP } from './codex'
import { comandoAgente, shellLogin, type ExtrasAgente } from './comandos'

export interface AlvoResolvido {
  terminalId: string
  cwd: string
  perfil: Perfil
  comandoInicial?: string
  /** Outro shell no lugar do PowerShell interativo (o login roda como -Command). */
  shell?: { arquivo: string; args: string[] }
  /** Variaveis a mais so deste terminal: a chave do servidor do Mãozinha para o Codex (T48.2). */
  ambienteExtra?: Record<string, string>
  /** Agente Codex: a pasta da conta e a conversa retomada, para a vigia achar o arquivo dela (T48.4). */
  codex?: { home: string; sessaoId?: string }
}

export interface DepsAlvo {
  home: string
  obterPerfil(id: string): Perfil
  obterQuadro(id: string): Quadro // lanca 'Quadro não encontrado'
  obterRepo(id: string): Repo
  /** A conversa do quadro ja esta gravada na pasta desta conta? */
  existeSessao(configDir: string, sessaoId: string): boolean
  /** A conversa do Codex a retomar (T48.3): a guardada, ou a principal se a guardada for de um subagente; null = sumiu. */
  sessaoCodex?(home: string, sessaoId: string): string | null
  /** Grava o settings da linha de status do agente (T17.2) e devolve o caminho; null = sem painel. */
  settingsDoAgente?(quadroId: string, somenteLeitura?: string[], lembrete?: string): string | null
  /** Garante o KANBAN.md do projeto (D52) e devolve a regra para o agente; null = sem kanban. */
  kanbanDoQuadro?(quadro: Quadro): string | null
  /** Grava o `--mcp-config` do agente (A19) e devolve o caminho; null = sem a ferramenta. */
  mcpDoQuadro?(quadroId: string): string | null
  /** Url e chave do servidor do Mãozinha para o Codex (T48.2); null = sem a ferramenta. */
  mcpCodexDoQuadro?(quadroId: string): { url: string; chave: string } | null
}

/** O Claude ganha linha de status, ganchos e arquivos; o Codex, regra e ferramentas pela linha de comando (T48.2). */
type DoComando = Pick<AlvoResolvido, 'comandoInicial' | 'ambienteExtra' | 'codex'>

function comandoDoQuadro(quadro: Quadro, perfil: Perfil, deps: DepsAlvo): DoComando {
  if (quadro.tipo !== 'agente') return {}
  // todo agente garante o kanban do projeto e recebe a regra (o Codex pelo developer_instructions, T48.2)
  const regra = deps.kanbanDoQuadro?.(quadro) ?? null
  if (!ehClaude(perfil.provedor)) {
    const retomar = (quadro.sessaoId && deps.sessaoCodex?.(perfil.configDir, quadro.sessaoId)) || undefined
    return codexDoQuadro(quadro, regra, deps, { home: perfil.configDir, ...(retomar ? { sessaoId: retomar } : {}) })
  }
  const sessao = quadro.sessaoId
    ? { id: quadro.sessaoId, existe: deps.existeSessao(perfil.configDir, quadro.sessaoId) }
    : undefined
  const repo = deps.obterRepo(quadro.repoId)
  const doClaude = arquivosDoClaude(quadro.id, regra, deps, compartilhadoPara(perfil, repo.caminho))
  const celular = quadro.celular ? { celular: `${repo.nome} · ${quadro.papel || quadro.titulo}` } : {}
  return { comandoInicial: comandoAgente(perfil.provedor, sessao, { ...doClaude, ...celular, modelo: quadro.modelo, esforco: quadro.esforco }) }
}

/** Codex (T48.2): a regra do kanban e a dos blocos nas instrucoes; o servidor do Mãozinha com a chave no ambiente. */
function codexDoQuadro(quadro: Quadro, regra: string | null, deps: DepsAlvo, codex: NonNullable<AlvoResolvido['codex']>): DoComando {
  const mcp = deps.mcpCodexDoQuadro?.(quadro.id) ?? null
  const regras = [regra, mcp ? REGRA_BLOCOS : null].filter(Boolean).join(' ')
  const mcpCodex = mcp ? { url: mcp.url, prazoSeg: PRAZO_CHAMADA_MS / 1000 } : undefined
  const sessao = codex.sessaoId ? { id: codex.sessaoId, existe: true } : undefined
  const escolhas = { modelo: quadro.modeloCodex, esforco: quadro.esforcoCodex }
  return {
    codex,
    comandoInicial: comandoAgente('codex', sessao, { regra: regras || undefined, mcpCodex, codex: escolhas }),
    ...(mcp ? { ambienteExtra: { [VARIAVEL_CHAVE_MCP]: mcp.chave } } : {}),
  }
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
    // D99: com o kanban, o lembrete vai junto de cada mensagem do usuario
    settings: deps.settingsDoAgente?.(quadroId, compartilhado ? [compartilhado] : [], regra ? LEMBRETE_DO_KANBAN : undefined) ?? undefined,
    mcp,
    regra: regras || undefined,
    ...(compartilhado ? { pastasExtras: [compartilhado] } : {}),
  }
}

export function resolverAlvo(alvo: AlvoTerminal, deps: DepsAlvo): AlvoResolvido {
  if (alvo.tipo === 'login') {
    const perfil = deps.obterPerfil(alvo.perfilId)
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
    ...comandoDoQuadro(quadro, perfil, deps),
  }
}
