import { describe, expect, it } from 'vitest'
import { linhaDaAbertura, nomeDoPai, nomeDoProcesso } from './processoPai'

describe('processo pai (Fatia 46)', () => {
  it('a linha da abertura traz o pid do pai e marca o --force-run', () => {
    expect(linhaDaAbertura('0.5.2', '41.0.0', 1234, ['exe'])).toBe('Mãozinha 0.5.2 abriu (Electron 41.0.0) · processo pai pid 1234')
    expect(linhaDaAbertura('0.5.2', '41.0.0', 1234, ['exe', '--force-run'])).toContain('· com --force-run')
  })

  it('o nome vem da primeira linha; lixo ou vazio nao vira nome', () => {
    expect(nomeDoProcesso('powershell.exe\r\n')).toBe('powershell.exe')
    expect(nomeDoProcesso('')).toBeNull()
    expect(nomeDoProcesso('a;b|c&d')).toBeNull()
    expect(nomeDoProcesso('x'.repeat(200))).toBeNull()
  })

  it('pergunta so pelo pid inteiro e positivo; erro ou prazo estourado vira null', async () => {
    const pedidos: string[][] = []
    const bom = (_c: string, args: string[]): Promise<string> => {
      pedidos.push(args)
      return Promise.resolve('explorer.exe\r\n')
    }
    expect(await nomeDoPai(88, bom)).toBe('explorer.exe')
    expect(pedidos[0]!.join(' ')).toContain('ProcessId=88')
    for (const ruim of [0, -1, 1.5, Number.NaN]) expect(await nomeDoPai(ruim, bom)).toBeNull()
    expect(pedidos).toHaveLength(1)
    expect(await nomeDoPai(88, () => Promise.reject(new Error('timeout')))).toBeNull()
  })
})
