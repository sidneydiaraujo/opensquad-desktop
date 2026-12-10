import { describe, expect, it } from 'vitest'
import { ArgumentosAtualizar, ArgumentosCriarBlocos, DEFINICOES_BLOCOS } from './definicoes'

describe('definicoes: alinhar (T43.1)', () => {
  const lado = { h: 'direita', v: 'baixo' }
  it('criar_blocos aceita o campo e recusa valor fora da lista', () => {
    const bloco = (alinhar: unknown) => ({ blocos: [{ ref: 'a', tipo: 'texto', x: 0, y: 0, alinhar }] })
    expect(ArgumentosCriarBlocos.safeParse(bloco(lado)).success).toBe(true)
    expect(ArgumentosCriarBlocos.safeParse(bloco({ h: 'centro', v: 'topo' })).success).toBe(false)
    expect(ArgumentosCriarBlocos.safeParse(bloco({ h: 'centro' })).success).toBe(false)
  })
  it('atualizar_blocos aceita o campo', () => {
    expect(ArgumentosAtualizar.safeParse({ blocos: [{ id: 'b_a', rev: 0, alinhar: lado }] }).success).toBe(true)
    expect(ArgumentosAtualizar.safeParse({ blocos: [{ id: 'b_a', rev: 0, alinhar: { h: 'x', v: 'cima' } }] }).success).toBe(false)
  })
  it('o campo aparece no esquema que o agente le (tools/list)', () => {
    for (const d of DEFINICOES_BLOCOS.filter((x) => x.name !== 'ler_blocos')) expect(JSON.stringify(d.inputSchema)).toContain('"alinhar"')
  })
})
