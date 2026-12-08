import { describe, expect, it } from 'vitest'
import { FERRAMENTAS_MCP, SERVIDOR_MCP } from '../../shared/contratoClaude'
import { FERRAMENTAS_NO_CLAUDE, NOME_SERVIDOR, noClaude } from './ferramentas'

describe('contrato do /mcp (F6, T42.6)', () => {
  it('o contrato com o Claude lista o mesmo servidor e as mesmas ferramentas que o MCP oferece', () => {
    expect(SERVIDOR_MCP).toBe(NOME_SERVIDOR)
    expect(FERRAMENTAS_MCP.map(noClaude)).toEqual(FERRAMENTAS_NO_CLAUDE)
  })
})
