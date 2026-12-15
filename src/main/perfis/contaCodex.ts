// Status de uma conta Codex (T48.1, D100) pelo `codex login status`: so se esta logada. O Mãozinha nunca le o auth.json
// (CLAUDE.md); quem le e o proprio Codex. E-mail e plano ficam vazios: o comando nao os mostra. Puro, menos `executar`.
import { join } from 'node:path'
import type { StatusConta } from '../../shared/model'
import type { Executar } from './conta'

/** Onde o pacote do npm (@openai/codex) guarda o exe nativo, a partir da pasta do `codex.cmd`. */
const NATIVOS = ['x64', 'arm64'].map((arq) =>
  join('node_modules', '@openai', 'codex', 'node_modules', `@openai/codex-win32-${arq}`, 'vendor', `${arq === 'x64' ? 'x86_64' : 'aarch64'}-pc-windows-msvc`, 'bin', 'codex.exe'),
)

/**
 * O codex.exe: um `codex.exe` no PATH (instalador proprio) ou o nativo de dentro do pacote do npm ao lado do `codex.cmd`.
 * O `.cmd` em si nao serve: o Node nao roda `.cmd` sem shell.
 */
export function localizarCodex(path: string, existe: (c: string) => boolean): string | null {
  const pastas = path.split(';').filter((p) => p !== '')
  for (const pasta of pastas) {
    const direto = join(pasta, 'codex.exe')
    if (existe(direto)) return direto
    if (!existe(join(pasta, 'codex.cmd'))) continue
    const nativo = NATIVOS.map((n) => join(pasta, n)).find(existe)
    if (nativo) return nativo
  }
  return null
}

/** A saida do `codex login status` (stdout e stderr juntos) e o codigo: logado ou nao, com o metodo no lugar do plano. */
export function interpretarStatusCodex(codigo: number | null, saida: string): StatusConta {
  const texto = saida.trim()
  if (/^Logged in/im.test(texto)) {
    const metodo = /using (?:an? )?(API key|ChatGPT)/i.exec(texto)?.[1]
    const plano = metodo ? (/chatgpt/i.test(metodo) ? 'ChatGPT' : 'API') : null
    return { logado: true, email: null, plano, erro: null }
  }
  if (/Not logged in/i.test(texto)) return { logado: false, email: null, plano: null, erro: null }
  return { logado: false, email: null, plano: null, erro: `Resposta inesperada do codex login status (código ${codigo ?? '?'})` }
}

export async function lerStatusCodex(exe: string | null, ambiente: Record<string, string>, executar: Executar): Promise<StatusConta> {
  if (exe === null) return { logado: false, email: null, plano: null, erro: 'Codex não encontrado' }
  try {
    const r = await executar(exe, ['login', 'status'], ambiente)
    return interpretarStatusCodex(r.codigo, `${r.stdout}\n${r.stderr}`)
  } catch (e) {
    const mensagem = e instanceof Error ? e.message : String(e)
    return { logado: false, email: null, plano: null, erro: `Falha ao consultar a conta: ${mensagem}` }
  }
}
