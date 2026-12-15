// A linha do agente Codex (T48.2, D100). O Codex 0.175 aceita configuracao por `-c chave=valor`; valor que nao e TOML
// vira texto literal, entao a regra vai sem aspas TOML (provado no PowerShell 5.1 com `codex debug prompt-input`).
// Nada vai para a pasta da conta (CODEX_HOME): tudo e da linha de comando ou do ambiente do terminal.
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

const opcao = (chaveValor: string): string => `-c ${literalPowerShell(chaveValor)}`

/** Texto numa linha so, sem controle nem aspa reta (A25); vazio = null. */
function linhaDaRegra(regra: string | undefined): string | null {
  // eslint-disable-next-line no-control-regex
  const linha = regra?.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  return linha ? semAspasDuplas(linha) : null
}

/** `codex` com o servidor do Mãozinha e as instrucoes extras (kanban, blocos); sem Enter. */
export function comandoCodex(regra: string | undefined, mcp: McpCodex | undefined): string {
  const partes = ['codex']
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
  return partes.join(' ')
}
