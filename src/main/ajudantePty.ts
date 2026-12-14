// node-pty no Windows: para fechar um terminal ele faz fork() do proprio exe com o script `conpty_console_list_agent`
// (lista os processos do console, para matar os filhos do shell). Com a trava RunAsNode desligada (D61), o fork nao vira
// Node: abre o Mãozinha inteiro. Com o app aberto, a copia esbarra na instancia unica e o node-pty espera 5 s e so mata o
// shell (os filhos ficam); ao fechar o app, a copia vira o app (a versao antiga reabre e o instalador desiste, D98).
// Aqui o main reconhece a chamada e faz so o papel do ajudante, antes de qualquer outra coisa.
import { createRequire } from 'node:module'

const AJUDANTE = /[\\/]conpty_console_list_agent(\.js)?$/i

/** A chamada do ajudante do node-pty: o pid do shell que vem depois do script (null se invalido); senao null. */
export function chamadaDoAjudante(argv: string[]): { pid: number | null } | null {
  const i = argv.findIndex((a) => AJUDANTE.test(a))
  if (i < 0) return null
  const pid = Number(argv[i + 1])
  return { pid: Number.isInteger(pid) && pid > 0 ? pid : null }
}

interface UtilsDoPty {
  loadNativeModule(nome: string): { module: { getConsoleProcessList(pid: number): number[] } }
}

/** A lista do console do shell, como o ajudante original faz; [] se o modulo nativo falhar. */
function listaDoConsole(pid: number): number[] {
  try {
    const exigir = createRequire(__filename)
    const utils = exigir('node-pty/lib/utils') as UtilsDoPty
    return utils.loadNativeModule('conpty_console_list').module.getConsoleProcessList(pid)
  } catch {
    return []
  }
}

/**
 * Se o processo e o ajudante do node-pty, responde ao pai pelo canal do fork e sai (true); senao false e o app segue.
 * Sem lista ou sem canal, sai do mesmo jeito: o node-pty cai no plano dele (mata so o shell depois de 5 s).
 */
export function atenderAjudantePty(argv: string[], sair: (codigo: number) => void): boolean {
  const chamada = chamadaDoAjudante(argv)
  if (!chamada) return false
  const lista = chamada.pid === null ? [] : listaDoConsole(chamada.pid)
  if (lista.length > 0 && typeof process.send === 'function') {
    process.send({ consoleProcessList: lista }, () => sair(0))
    setTimeout(() => sair(0), 2000).unref()
  } else {
    sair(0)
  }
  return true
}
