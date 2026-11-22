// O Claude ainda roda dentro do terminal? (T29.1) O Claude nao avisa pelo OSC 7501 quando sai, e o
// ultimo estado ("parado") fica guardado: antes de digitar algo para o agente, o main confere se o
// PowerShell do quadro tem um claude.exe filho. Prova de 21/10/2026: depois do "No, exit" a Lousa
// digitava a apresentacao no PowerShell (que recusava a linha, mas nao era para chegar la).
import { execFile } from 'node:child_process'
import { PROCESSO_CLAUDE } from '../../shared/contratoClaude'

export type RodarComando = (arquivo: string, args: string[]) => Promise<string>

/** Comando fixo; o pid e numero conferido, nunca texto de fora. */
export function argumentosDaBusca(pid: number): string[] {
  if (!Number.isInteger(pid) || pid <= 0) throw new Error('pid inválido')
  return [
    '-NoLogo',
    '-NoProfile',
    '-NonInteractive',
    '-Command',
    `@(Get-CimInstance Win32_Process -Filter 'ParentProcessId=${pid}' | Where-Object { $_.Name -eq '${PROCESSO_CLAUDE}' }).Count`,
  ]
}

export async function temClaudeDentro(pid: number, rodar: RodarComando): Promise<boolean> {
  try {
    return Number.parseInt((await rodar('powershell.exe', argumentosDaBusca(pid))).trim(), 10) > 0
  } catch {
    return false // na duvida, nao digita
  }
}

export const rodarReal: RodarComando = (arquivo, args) =>
  new Promise((resolve, reject) => {
    execFile(arquivo, args, { windowsHide: true, timeout: 10000 }, (erro, saida) => (erro ? reject(erro) : resolve(saida)))
  })

/**
 * D69: quantos programas rodam dentro do PowerShell do terminal comum (um `npm run dev`, um build).
 * O conhost do console nao conta. Comando fixo; o pid e numero conferido.
 */
export function argumentosDaContagem(pid: number): string[] {
  if (!Number.isInteger(pid) || pid <= 0) throw new Error('pid inválido')
  return [
    '-NoLogo',
    '-NoProfile',
    '-NonInteractive',
    '-Command',
    `@(Get-CimInstance Win32_Process -Filter 'ParentProcessId=${pid}' | Where-Object { $_.Name -ne 'conhost.exe' }).Count`,
  ]
}

/** Na duvida (o comando falhou), conta como ocupado: melhor nao atualizar. */
export async function programasDentro(pid: number, rodar: RodarComando): Promise<number> {
  try {
    const n = Number.parseInt((await rodar('powershell.exe', argumentosDaContagem(pid))).trim(), 10)
    return Number.isNaN(n) ? 1 : n
  } catch {
    return 1
  }
}
