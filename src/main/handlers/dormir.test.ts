import { beforeEach, describe, expect, it, vi } from 'vitest'

const canais = vi.hoisted(() => new Map<string, (evento: unknown, bruto: unknown) => Promise<unknown>>())
vi.mock('electron', () => ({
  app: { getPath: () => 'C:\\dados', isPackaged: false },
  ipcMain: { handle: (canal: string, fn: (evento: unknown, bruto: unknown) => Promise<unknown>) => canais.set(canal, fn) },
}))
vi.mock('../log', () => ({ log: () => undefined }))

const { IPC } = await import('../../shared/ipc')
const { paginaDoApp } = await import('../paginaDoApp')
const { registrarHandlerDormir } = await import('./dormir')

const quadros = {
  obter: (id: string) => {
    if (id === 'a1' || id === 't1') return { id }
    if (id === 'dorme') return { id, dormindo: true }
    throw new Error('Quadro não encontrado')
  },
}
const adormecer = vi.fn()
registrarHandlerDormir({ quadros } as never, adormecer)
const chamar = (bruto: unknown) => canais.get(IPC.agentesDormir)!({ senderFrame: { url: paginaDoApp().arquivo } }, bruto)

describe('agentes:dormir (D112)', () => {
  beforeEach(() => adormecer.mockClear())

  it('agente ou terminal comum: dorme na hora', async () => {
    await chamar({ quadroId: 'a1' })
    await chamar({ quadroId: 't1' })
    expect(adormecer.mock.calls.map((c) => c[0])).toEqual(['a1', 't1'])
  })
  it('quem ja dorme: nada (segundo clique)', async () => {
    await chamar({ quadroId: 'dorme' })
    expect(adormecer).not.toHaveBeenCalled()
  })
  it('quadro desconhecido ou pedido torto: recusa sem fechar nada', async () => {
    await expect(chamar({ quadroId: 'login:x' })).rejects.toThrow()
    await expect(chamar({ quadroId: '' })).rejects.toThrow()
    await expect(chamar({})).rejects.toThrow()
    expect(adormecer).not.toHaveBeenCalled()
  })
})
