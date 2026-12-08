import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

// F1b: o canal app:aparenciaJanela. A tela manda so o nome do tema; a cor e o arquivo saem do main.
const canais = vi.hoisted(() => new Map<string, (evento: unknown, bruto: unknown) => Promise<unknown>>())
const pintar = vi.hoisted(() => vi.fn())
vi.mock('electron', () => ({
  app: { getVersion: () => '0.0.0' },
  clipboard: {},
  shell: {},
  BrowserWindow: { getAllWindows: () => [{ setBackgroundColor: pintar }] },
  ipcMain: { handle: (canal: string, fn: (evento: unknown, bruto: unknown) => Promise<unknown>) => canais.set(canal, fn) },
}))
vi.mock('../log', () => ({ log: () => undefined }))

const { IPC } = await import('../../shared/ipc')
const { FUNDO_DA_JANELA } = await import('../../shared/tema')
const { paginaDoApp } = await import('../paginaDoApp')
const { lerTemaDaJanela } = await import('../janela/aparenciaJanela')
const { registrarHandlersApp } = await import('./app')

const pasta = mkdtempSync(join(tmpdir(), 'lousa-aparencia-'))
const arquivo = join(pasta, 'aparencia.json')
const daTela = { senderFrame: { url: paginaDoApp().arquivo } }
const chamar = (bruto: unknown, evento: unknown = daTela) => canais.get(IPC.appAparenciaJanela)!(evento, bruto)

registrarHandlersApp(join(pasta, 'logs'), arquivo)
afterAll(() => rmSync(pasta, { recursive: true, force: true }))

describe('app:aparenciaJanela', () => {
  beforeEach(() => pintar.mockClear())

  it('escuro: pinta a janela na cor do tema e grava para a proxima abertura', async () => {
    await chamar({ tema: 'escuro' })
    expect(pintar).toHaveBeenCalledWith(FUNDO_DA_JANELA.escuro)
    expect(lerTemaDaJanela(readFileSync(arquivo, 'utf8'))).toBe('escuro')
  })

  it('claro: volta a cor e o arquivo', async () => {
    await chamar({ tema: 'claro' })
    expect(pintar).toHaveBeenCalledWith(FUNDO_DA_JANELA.claro)
    expect(lerTemaDaJanela(readFileSync(arquivo, 'utf8'))).toBe('claro')
  })

  it('cor ou caminho mandado pela tela e ignorado; tema estranho e recusado sem pintar', async () => {
    await chamar({ tema: 'escuro', cor: '#ff0000', arquivo: 'C:\\Users\\x\\.claude\\a.json' })
    expect(pintar).toHaveBeenCalledWith(FUNDO_DA_JANELA.escuro)
    pintar.mockClear()
    for (const bruto of [{ tema: 'roxo' }, { tema: '#fff' }, {}, undefined]) await expect(chamar(bruto)).rejects.toThrow()
    expect(pintar).not.toHaveBeenCalled()
    expect(lerTemaDaJanela(readFileSync(arquivo, 'utf8'))).toBe('escuro')
  })

  it('origem fora do app e recusada', async () => {
    await expect(chamar({ tema: 'claro' }, { senderFrame: { url: 'https://mal.com/' } })).rejects.toThrow(/IPC recusado/)
    expect(pintar).not.toHaveBeenCalled()
  })
})
