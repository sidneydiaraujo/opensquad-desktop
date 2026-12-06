import { describe, expect, it, vi } from 'vitest'
import type { Quadro } from '../../shared/model'

// T40.4: `blocoOrigem` e so um id (ate 100 letras). Conta, pasta e comando continuam vindo do main.
const canais = vi.hoisted(() => new Map<string, (evento: unknown, bruto: unknown) => Promise<unknown>>())
vi.mock('electron', () => ({
  app: { getPath: () => 'C:/dados', isPackaged: false },
  ipcMain: { handle: (canal: string, fn: (evento: unknown, bruto: unknown) => Promise<unknown>) => canais.set(canal, fn) },
}))
vi.mock('../log', () => ({ log: () => undefined }))

const { IPC } = await import('../../shared/ipc')
const { paginaDoApp } = await import('../paginaDoApp')
const { registrarHandlersQuadros } = await import('./quadros')
type Servico = Parameters<typeof registrarHandlersQuadros>[0]

const novo = (tipo: Quadro['tipo']): Quadro => ({
  id: 'q_novo', repoId: 'r1', perfilId: 'pessoal', tipo, titulo: 'Claude 1', caixa: { x: 0, y: 0, largura: 1, altura: 1 },
})
const abrirDoBloco = vi.fn(async (_b: string, _q: Quadro) => 'aviso do bloco' as string | null)
const quadros = { criar: vi.fn((_r: string, tipo: Quadro['tipo']) => novo(tipo)) } as unknown as Servico
registrarHandlersQuadros(quadros, { mudou: () => undefined }, { perfis: { obter: vi.fn() }, repos: { adicionar: vi.fn() } }, abrirDoBloco)

const daTela = { senderFrame: { url: paginaDoApp().arquivo } }
const criar = (extra: object) =>
  canais.get(IPC.quadrosCriar)!(daTela, { repoId: 'r1', tipo: 'agente', perfilId: 'pessoal', ...extra })

describe('quadros:criar com blocoOrigem', () => {
  it('101 letras e recusado antes de criar', async () => {
    abrirDoBloco.mockClear()
    await expect(criar({ blocoOrigem: 'b'.repeat(101) })).rejects.toThrow()
    expect(quadros.criar).not.toHaveBeenCalled()
    expect(abrirDoBloco).not.toHaveBeenCalled()
  })

  it('agente com blocoOrigem: liga e devolve o aviso', async () => {
    const r = await criar({ blocoOrigem: 'b_a' })
    expect(abrirDoBloco).toHaveBeenCalledWith('b_a', novo('agente'))
    expect(r).toEqual({ quadro: novo('agente'), repo: null, aviso: 'aviso do bloco' })
  })

  it('terminal comum ignora o blocoOrigem; sem ele, nada muda', async () => {
    abrirDoBloco.mockClear()
    expect(await criar({ tipo: 'terminal', blocoOrigem: 'b_a' })).toEqual({ quadro: novo('terminal'), repo: null })
    expect(await criar({})).toEqual({ quadro: novo('agente'), repo: null })
    expect(abrirDoBloco).not.toHaveBeenCalled()
  })
})
