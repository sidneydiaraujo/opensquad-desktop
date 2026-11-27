// Investigacao do Remote Control (A33, D71; pedido de 27/11: "mandar prompt pelo celular nos terminais").
// ABRE UM CLAUDE DE VERDADE (conta Pessoal, ~/.claude-pessoal) na <pasta> ja confiada e mostra a tela
// e o que o log de depuracao do Claude conta da ponte com o claude.ai. Modos:
//   abrir    : abre com `--remote-control <nome>` (sem mensagem)
//   comando  : abre sem a opcao, digita `/remote-control` e aceita a pergunta (sem mensagem)
//   retomar  : a linha que o Mãozinha monta: abre uma conversa nova, manda "responda so: ok" (UMA
//              mensagem curta), sai e retoma com `--remote-control <nome> --resume <id>`
// uso: set ELECTRON_RUN_AS_NODE=1
//      node_modules\electron\dist\electron.exe provas\apoio\celular-claude.mjs <pasta> <modo>
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const MODOS = ['abrir', 'comando', 'retomar']
const NOME = 'Maozinha · prova do celular'
const [pastaArg, modo = 'abrir'] = process.argv.slice(2)
const pasta = pastaArg && resolve(pastaArg)
if (!pasta || !existsSync(pasta) || !MODOS.includes(modo)) {
  console.log(`uso: celular-claude.mjs <pasta-confiada> <${MODOS.join('|')}>`)
  process.exit(2)
}
const pty = createRequire(import.meta.url)('node-pty')
const conta = join(homedir(), '.claude-pessoal')
const exe = join(homedir(), '.local', 'bin', 'claude.exe')
const env = { CLAUDE_CONFIG_DIR: conta }
for (const k of ['SystemRoot', 'SYSTEMROOT', 'PATH', 'Path', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'TEMP', 'TMP', 'HOMEDRIVE', 'HOMEPATH', 'USERNAME', 'COMPUTERNAME', 'PATHEXT', 'ComSpec']) {
  if (process.env[k]) env[k] = process.env[k]
}
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))
const ESC = String.fromCharCode(27)
const BEL = String.fromCharCode(7)
const ENTER = String.fromCharCode(13)
const CTRL_C = String.fromCharCode(3)
const SEM_OSC = new RegExp(`${ESC}\\][^${BEL}]*(${BEL}|${ESC}\\\\)`, 'g')
const SEM_CSI = new RegExp(`${ESC}\\[[0-9;?]*[ -/]*[@-~]`, 'g')
const limpo = (s) => s.replace(SEM_OSC, '').replace(SEM_CSI, '').split(ENTER).join('')
const tela = (s) =>
  limpo(s)
    .split('\n')
    .filter((l) => l.trim())
    .slice(-12)
    .join('\n')

/** Abre o Claude, roda `fazer` com o terminal e fecha; devolve a saida e o log de depuracao. */
async function rodar(args, fazer) {
  const log = join(process.env.TEMP, `lousa-celular-${process.pid}-${randomUUID().slice(0, 8)}.log`)
  let saida = ''
  const p = pty.spawn(exe, [...args, '--debug-file', log], { name: 'xterm-256color', cols: 120, rows: 40, cwd: pasta, env })
  let saiu = false
  p.onExit(() => (saiu = true))
  p.onData((d) => (saida += d))
  await esperar(14000)
  await fazer(p)
  p.write(CTRL_C)
  await esperar(500)
  p.write(CTRL_C)
  await esperar(2500)
  // matar quem ja saiu da "AttachConsole failed" no node-pty
  if (!saiu) p.kill()
  const texto = existsSync(log) ? readFileSync(log, 'utf8') : ''
  rmSync(log, { force: true })
  return { saida, log: texto }
}

/** O que importa do log: conectou, o nome da sessao e a conversa retomada. */
const daPonte = (log) =>
  log
    .split('\n')
    .filter((l) => /state=connected|Created session|title|session.?name|resum|Torn down|bridge.*(error|fail)/i.test(l))
    .map((l) => l.replace(/^\S+ /, '').slice(0, 200))
    .join('\n')

if (modo === 'abrir') {
  const r = await rodar(['--remote-control', NOME], () => esperar(10000))
  console.log('--- tela:\n' + tela(r.saida) + '\n--- ponte:\n' + daPonte(r.log))
} else if (modo === 'comando') {
  const r = await rodar([], async (p) => {
    p.write('/remote-control')
    await esperar(1500)
    p.write(ENTER)
    await esperar(4000)
    p.write(ENTER) // 1. Enable Remote Control
    await esperar(15000)
  })
  console.log('--- tela:\n' + tela(r.saida) + '\n--- ponte:\n' + daPonte(r.log))
} else {
  const id = randomUUID()
  await rodar(['--session-id', id], async (p) => {
    p.write('responda so: ok')
    await esperar(300)
    p.write(ENTER)
    await esperar(20000)
  })
  const r = await rodar(['--remote-control', NOME, '--resume', id], () => esperar(12000))
  const retomou = limpo(r.saida).includes('responda so: ok')
  console.log(`--- conversa ${id} retomada com a mensagem de antes na tela: ${retomou}`)
  console.log('--- tela:\n' + tela(r.saida) + '\n--- ponte:\n' + daPonte(r.log))
}
process.exit(0)
