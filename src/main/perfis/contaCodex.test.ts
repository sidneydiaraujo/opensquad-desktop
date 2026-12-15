import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { interpretarStatusCodex, lerStatusCodex, localizarCodex } from './contaCodex'

const NPM = 'C:\\Users\\ana\\AppData\\Roaming\\npm'
const NATIVO = join(NPM, 'node_modules', '@openai', 'codex', 'node_modules', '@openai', 'codex-win32-x64', 'vendor', 'x86_64-pc-windows-msvc', 'bin', 'codex.exe')

describe('localizarCodex (T48.1)', () => {
  it('pelo npm: acha o exe nativo ao lado do codex.cmd', () => {
    const existe = (c: string): boolean => [join(NPM, 'codex.cmd'), NATIVO].includes(c)
    expect(localizarCodex(`C:\\Windows;${NPM}`, existe)).toBe(NATIVO)
  })

  it('codex.exe direto no PATH tem a vez', () => {
    const existe = (c: string): boolean => c === join('D:\\bin', 'codex.exe')
    expect(localizarCodex('D:\\bin', existe)).toBe(join('D:\\bin', 'codex.exe'))
  })

  it('so o .cmd, sem o nativo, ou nada: null', () => {
    expect(localizarCodex(NPM, (c) => c === join(NPM, 'codex.cmd'))).toBeNull()
    expect(localizarCodex('', () => true)).toBeNull()
  })
})

describe('interpretarStatusCodex (T48.1)', () => {
  it('logado pelo ChatGPT', () => {
    expect(interpretarStatusCodex(0, 'Logged in using ChatGPT\n')).toEqual({ logado: true, email: null, plano: 'ChatGPT', erro: null })
  })

  it('logado por chave de API', () => {
    expect(interpretarStatusCodex(0, 'Logged in using an API key - sk-proj-***ABCD')).toMatchObject({ logado: true, plano: 'API' })
  })

  it('sem login nao e erro', () => {
    expect(interpretarStatusCodex(1, '\nNot logged in\n')).toEqual({ logado: false, email: null, plano: null, erro: null })
  })

  it('saida estranha vira erro com o codigo', () => {
    expect(interpretarStatusCodex(2, 'boom')).toMatchObject({ logado: false, erro: expect.stringContaining('código 2') })
  })

  it('sem exe ou com falha ao rodar: erro, sem logado', async () => {
    expect(await lerStatusCodex(null, {}, vi.fn())).toMatchObject({ logado: false, erro: 'Codex não encontrado' })
    const falha = vi.fn().mockRejectedValue(new Error('tempo'))
    expect(await lerStatusCodex('C:\\codex.exe', {}, falha)).toMatchObject({ logado: false, erro: 'Falha ao consultar a conta: tempo' })
  })

  it('roda login status com o ambiente da conta', async () => {
    const executar = vi.fn().mockResolvedValue({ codigo: 0, stdout: '', stderr: 'Logged in using ChatGPT' })
    expect(await lerStatusCodex('C:\\codex.exe', { CODEX_HOME: 'C:\\c' }, executar)).toMatchObject({ logado: true })
    expect(executar).toHaveBeenCalledWith('C:\\codex.exe', ['login', 'status'], { CODEX_HOME: 'C:\\c' })
  })
})
