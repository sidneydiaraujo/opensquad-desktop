import { describe, expect, it } from 'vitest'
import { comandoCodex } from './codex'

const MCP = { url: 'http://127.0.0.1:50123/mcp', prazoSeg: 360 }

describe('comandoCodex (T48.2)', () => {
  it('sem regra nem servidor: so o programa', () => {
    expect(comandoCodex(undefined, undefined)).toBe('codex --disable tui_workspace -c check_for_update_on_startup=false')
  })

  it('o servidor do Mãozinha vai por -c, com a chave pela variavel e sem as ferramentas de colegas', () => {
    expect(comandoCodex(undefined, MCP)).toBe(
      "codex --disable tui_workspace -c check_for_update_on_startup=false -c 'mcp_servers.maozinha.url=http://127.0.0.1:50123/mcp' -c 'mcp_servers.maozinha.bearer_token_env_var=MAOZINHA_MCP_CHAVE'" +
        " -c 'mcp_servers.maozinha.tool_timeout_sec=360' -c 'mcp_servers.maozinha.disabled_tools=[''criar_colegas'',''esperar_colegas'']'",
    )
  })

  it('a regra vira developer_instructions numa linha, sem aspa reta e com a aspa simples dobrada', () => {
    const c = comandoCodex('Mova o card "Pendente"\r\nde C:\\x\\KANBAN.md (o d\'água).', undefined)
    expect(c).toBe("codex --disable tui_workspace -c check_for_update_on_startup=false -c 'developer_instructions=Mova o card “Pendente” de C:\\x\\KANBAN.md (o d''água).'")
    expect(c).not.toMatch(/[\r\n]/)
  })

  it('url fora do 127.0.0.1 do Mãozinha nao entra', () => {
    expect(comandoCodex(undefined, { url: 'http://exemplo.com/mcp', prazoSeg: 1 })).toBe('codex --disable tui_workspace -c check_for_update_on_startup=false')
  })

  it('retomar: codex resume com as opcoes antes e o id no fim (T48.3); id fora do formato nao entra', () => {
    const id = '01a27ad1-99bc-7f41-a76e-3d321ec18379'
    expect(comandoCodex('Regra.', undefined, id)).toBe(`codex resume --disable tui_workspace -c check_for_update_on_startup=false -c 'developer_instructions=Regra.' ${id}`)
    expect(comandoCodex(undefined, undefined, 'x; rm')).toBe('codex --disable tui_workspace -c check_for_update_on_startup=false')
  })

  it('modelo e esforco do quadro (T48.7): -m e model_reasoning_effort; valor fora da lista nao entra', () => {
    const base = 'codex --disable tui_workspace -c check_for_update_on_startup=false'
    expect(comandoCodex(undefined, undefined, undefined, { modelo: 'gpt-6.3-astra', esforco: 'ultra' })).toBe(
      `${base} -m gpt-6.3-astra -c 'model_reasoning_effort=ultra'`,
    )
    const id = '00000000-0000-4000-8000-000000000001'
    expect(comandoCodex(undefined, undefined, id, { modelo: 'gpt-x' })).toBe(
      `codex resume --disable tui_workspace -c check_for_update_on_startup=false -m gpt-x ${id}`,
    )
    expect(comandoCodex(undefined, undefined, undefined, { modelo: 'gpt x; rm', esforco: 'mega' as never })).toBe(base)
  })
})
