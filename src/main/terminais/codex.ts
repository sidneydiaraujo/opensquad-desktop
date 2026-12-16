// A linha do agente Codex (T48.2, D100). O Codex 0.175 aceita configuracao por `-c chave=valor`; valor que nao e TOML
// vira texto literal, entao a regra vai sem aspas TOML (provado no PowerShell 5.1 com `codex debug prompt-input`).
// Nada vai para a pasta da conta (CODEX_HOME): tudo e da linha de comando ou do ambiente do terminal.
import { ESFORCOS_CODEX, FORMATO_MODELO_CODEX, type EsforcoCodex } from '../../shared/model'
import { literalPowerShell, semAspasDuplas } from './comandos'

/** O servidor do Mãozinha para o Codex: a chave Bearer vai em `VARIAVEL_CHAVE_MCP` no ambiente do terminal. */
export interface McpCodex {
  url: string
  prazoSeg: number
}

export const VARIAVEL_CHAVE_MCP = 'MAOZINHA_MCP_CHAVE'
const SERVIDOR = 'mcp_servers.maozinha'
/** Colegas so quando o Codex tiver estado (T48.4): sem ele o `esperar_colegas` nao sabe quando terminou. */
const SEM_COLEGAS = "[''criar_colegas'',''esperar_colegas'']"

/**
 * O "Command Center" do Codex 0.175 (lista de todas as conversas da conta) abre com o foco: o Enter abria outra
 * conversa em vez de enviar a mensagem (prova codex-vivo, 15/12/2026). Na lousa cada quadro ja e uma conversa.
 */
const SEM_PAINEL = '--disable tui_workspace'
/**
 * O aviso de versao nova abre com "1. Update now" marcado: um Enter do Mãozinha (mensagem do time) rodaria o
 * `npm install -g @openai/codex`. Atualizar o Codex fica com o Sidney, fora do quadro.
 */
const SEM_AVISO_DE_VERSAO = '-c check_for_update_on_startup=false'

const opcao = (chaveValor: string): string => `-c ${literalPowerShell(chaveValor)}`

/** Texto numa linha so, sem controle nem aspa reta (A25); vazio = null. */
function linhaDaRegra(regra: string | undefined): string | null {
  // eslint-disable-next-line no-control-regex
  const linha = regra?.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  return linha ? semAspasDuplas(linha) : null
}

/** O modelo e o esforco escolhidos no cabecalho do quadro (T48.7); so valores conferidos chegam a linha. */
export interface EscolhasCodex {
  modelo?: string
  esforco?: EsforcoCodex
}

function argumentosDasEscolhas(e: EscolhasCodex): string[] {
  const args: string[] = []
  if (e.modelo && FORMATO_MODELO_CODEX.test(e.modelo)) args.push(`-m ${e.modelo}`)
  if (e.esforco && ESFORCOS_CODEX.includes(e.esforco)) args.push(opcao(`model_reasoning_effort=${e.esforco}`))
  return args
}

const FORMATO_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * `codex` com o servidor do Mãozinha e as instrucoes extras (kanban, blocos); sem Enter. Com `retomar` (o id da
 * conversa que a vigia achou, T48.3): `codex resume <opcoes> <id>`, a mesma conversa.
 */
export function comandoCodex(regra: string | undefined, mcp: McpCodex | undefined, retomar?: string, escolhas: EscolhasCodex = {}): string {
  const id = retomar && FORMATO_ID.test(retomar) ? retomar : null
  const partes = [...(id ? ['codex', 'resume'] : ['codex']), SEM_PAINEL, SEM_AVISO_DE_VERSAO, ...argumentosDasEscolhas(escolhas)]
  if (mcp && /^http:\/\/127\.0\.0\.1:\d+\/mcp$/.test(mcp.url)) {
    partes.push(
      opcao(`${SERVIDOR}.url=${mcp.url}`),
      opcao(`${SERVIDOR}.bearer_token_env_var=${VARIAVEL_CHAVE_MCP}`),
      opcao(`${SERVIDOR}.tool_timeout_sec=${Math.max(1, Math.round(mcp.prazoSeg))}`),
      `-c '${SERVIDOR}.disabled_tools=${SEM_COLEGAS}'`,
    )
  }
  const linha = linhaDaRegra(regra)
  if (linha) partes.push(opcao(`developer_instructions=${linha}`))
  if (id) partes.push(id)
  return partes.join(' ')
}
