// Diagnostico (Fatia 46): quem abriu o Mãozinha. Em toda atualizacao a versao antiga abria de novo ~1 s depois de
// fechar, e nada no codigo chama o exe; o registro passa a dizer o pai (nome e pid) e se veio com `--force-run`.
// So registro: roda depois da abertura, com prazo curto, e qualquer falha vira "nao achei".
import { execFile } from 'node:child_process'

export type Rodar = (comando: string, args: string[], prazoMs: number) => Promise<string>

const PRAZO_MS = 3000

const rodarReal: Rodar = (comando, args, prazoMs) =>
  new Promise((resolve, reject) => {
    execFile(comando, args, { timeout: prazoMs, windowsHide: true }, (erro, saida) => (erro ? reject(erro) : resolve(saida)))
  })

/** A linha "abriu": versao, Electron, o pid do pai e se o app veio com `--force-run` (o instalador silencioso). */
export function linhaDaAbertura(versao: string, electron: string, ppid: number, argv: string[]): string {
  const forcado = argv.includes('--force-run') ? ' · com --force-run' : ''
  return `Mãozinha ${versao} abriu (Electron ${electron}) · processo pai pid ${ppid}${forcado}`
}

/** O nome que o PowerShell devolveu (uma linha, so letras, numeros e . _ - espaco); qualquer outra coisa = null. */
export function nomeDoProcesso(saida: string): string | null {
  const nome = saida.split(/\r?\n/)[0]?.trim() ?? ''
  return /^[\w .()-]{1,80}$/.test(nome) ? nome : null
}

/** O nome do processo `pid` (ex. powershell.exe, explorer.exe); null se nao deu em 3 s. */
export async function nomeDoPai(pid: number, rodar: Rodar = rodarReal): Promise<string | null> {
  if (!Number.isInteger(pid) || pid <= 0) return null
  try {
    const comando = `(Get-CimInstance Win32_Process -Filter "ProcessId=${pid}").Name`
    const saida = await rodar('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', comando], PRAZO_MS)
    return nomeDoProcesso(saida)
  } catch {
    return null
  }
}
