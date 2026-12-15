import { describe, expect, it } from 'vitest'
import { comandoCodex } from './codex'

const MCP = { url: 'http://127.0.0.1:50123/mcp', prazoSeg: 360 }

describe('comandoCodex (T48.2)', () => {
  it('sem regra nem servidor: so o programa', () => {
    expect(comandoCodex(undefined, undefined)).toBe('codex')
  })

  it('o servidor do Mãozinha vai por -c, com a chave pela variavel e sem as ferramentas de colegas', () => {
    expect(comandoCodex(undefined, MCP)).toBe(
      "codex -c 'mcp_servers.maozinha.url=http://127.0.0.1:50123/mcp' -c 'mcp_servers.maozinha.bearer_token_env_var=MAOZINHA_MCP_CHAVE'" +
        " -c 'mcp_servers.maozinha.tool_timeout_sec=360' -c 'mcp_servers.maozinha.disabled_tools=[''criar_colegas'',''esperar_colegas'']'",
    )
  })

  it('a regra vira developer_instructions numa linha, sem aspa reta e com a aspa simples dobrada', () => {
    const c = comandoCodex('Mova o card "Pendente"\r\nde C:\\x\\KANBAN.md (o d\'água).', undefined)
    expect(c).toBe("codex -c 'developer_instructions=Mova o card “Pendente” de C:\\x\\KANBAN.md (o d''água).'")
    expect(c).not.toMatch(/[\r\n]/)
  })

  it('url fora do 127.0.0.1 do Mãozinha nao entra', () => {
    expect(comandoCodex(undefined, { url: 'http://exemplo.com/mcp', prazoSeg: 1 })).toBe('codex')
  })
})
