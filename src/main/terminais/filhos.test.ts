import { describe, expect, it } from 'vitest'
import { argumentosDaBusca, argumentosDaContagem, programasDentro, temClaudeDentro } from './filhos'

describe('temClaudeDentro (T29.1)', () => {
  it('pergunta so pelos filhos claude.exe daquele pid', () => {
    const args = argumentosDaBusca(1234)
    expect(args.at(-1)).toContain("ParentProcessId=1234")
    expect(args.at(-1)).toContain("'claude.exe'")
  })

  it('pid que nao e numero inteiro positivo e recusado (nada de texto de fora no comando)', () => {
    expect(() => argumentosDaBusca(Number.NaN)).toThrow('pid inválido')
    expect(() => argumentosDaBusca(-1)).toThrow('pid inválido')
    expect(() => argumentosDaBusca(1.5)).toThrow('pid inválido')
  })

  it('conta > 0 e sim; 0, saida estranha ou erro e nao', async () => {
    expect(await temClaudeDentro(10, async () => '1\r\n')).toBe(true)
    expect(await temClaudeDentro(10, async () => '0\r\n')).toBe(false)
    expect(await temClaudeDentro(10, async () => 'erro')).toBe(false)
    expect(
      await temClaudeDentro(10, async () => {
        throw new Error('powershell falhou')
      }),
    ).toBe(false)
  })
})

describe('programasDentro (D69)', () => {
  it('conta os filhos sem o conhost; erro ou resposta estranha contam como ocupado', async () => {
    expect(argumentosDaContagem(42).at(-1)).toContain('ParentProcessId=42')
    expect(argumentosDaContagem(42).at(-1)).toContain('conhost.exe')
    expect(() => argumentosDaContagem(-1)).toThrow('pid inválido')
    expect(await programasDentro(42, async () => '0\r\n')).toBe(0)
    expect(await programasDentro(42, async () => '2')).toBe(2)
    expect(await programasDentro(42, async () => 'x')).toBe(1)
    expect(
      await programasDentro(42, async () => {
        throw new Error('sem powershell')
      }),
    ).toBe(1)
  })
})
