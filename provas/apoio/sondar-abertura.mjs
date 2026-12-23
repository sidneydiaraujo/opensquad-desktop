// O que o agente mostra ao abrir numa pasta nova, sem o Mãozinha: a pergunta de confianca e quanto demora (Fatia 51). Claude ou
// Codex de verdade, nenhuma mensagem. Abre como o app (PowerShell com o comando numa variavel) e imprime a tela sem cores.
// uso: node provas/apoio/sondar-abertura.mjs <claude|codex> <pasta nova> [aceitar]
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
/* eslint-disable no-control-regex */
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const [programa, pastaPedida, aceitar] = process.argv.slice(2)
const pasta = resolve(pastaPedida)
mkdirSync(pasta, { recursive: true })
const pty = createRequire(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'package.json'))('node-pty')
const PERMITIDAS = ['SystemRoot', 'windir', 'ComSpec', 'PATHEXT', 'PATH', 'Path', 'TEMP', 'TMP', 'USERPROFILE', 'USERNAME', 'APPDATA', 'LOCALAPPDATA', 'HOMEDRIVE', 'HOMEPATH', 'ProgramData', 'ProgramFiles', 'PSModulePath', 'NUMBER_OF_PROCESSORS', 'PROCESSOR_ARCHITECTURE', 'OS']
const env = Object.fromEntries(PERMITIDAS.filter((k) => process.env[k]).map((k) => [k, process.env[k]]))
env.Path = `${homedir()}\\.local\\bin;${env.Path ?? env.PATH}`
delete env.PATH
if (programa === 'claude') env.CLAUDE_CONFIG_DIR = join(homedir(), '.claude-pessoal')
env.MAOZINHA_ABRIR = programa === 'claude' ? "claude --append-system-prompt 'Olá, teste com “aspas” e ação.'" : 'codex --disable tui_workspace -c check_for_update_on_startup=false'
const abrir = '$c = $env:MAOZINHA_ABRIR; Remove-Item Env:MAOZINHA_ABRIR; Invoke-Expression $c'
const filho = pty.spawn('powershell.exe', ['-NoLogo', '-NoExit', '-Command', abrir], { cols: 110, rows: 34, cwd: pasta, env })
const inicio = Date.now()
let bruto = ''
const limpar = (t) => t.replace(/\x1b\[(\d*)C/g, (_, n) => ' '.repeat(Number(n) || 1)).replace(/\x1b\[\d*(;\d*)?H/g, '\n').replace(/\x1b\][^\x07\x1b]*(\x07|\x1b\\)/g, '').replace(/\x1b[[(][0-9;?<>=]*[A-Za-z]/g, '').replace(/\r/g, '')
let primeira = 0
filho.onData((d) => {
  if (!primeira && limpar(d).trim()) primeira = Date.now() - inicio
  bruto += d
})
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const mostrar = (nome) => console.log(`\n===== ${nome} (${Date.now() - inicio} ms)\n${limpar(bruto).split('\n').map((l) => l.trimEnd()).filter(Boolean).slice(-45).join('\n')}`)
for (let i = 0; i < 80 && !/trust/i.test(limpar(bruto)); i++) await espera(250)
await espera(1500)
mostrar('pergunta')
console.log('primeira saida em', primeira, 'ms')
if (aceitar) {
  bruto = ''
  filho.write(aceitar === 'baixo' ? '\x1b[B' : '\r')
  await espera(1500)
  if (aceitar === 'baixo') filho.write('\r')
  await espera(7000)
  mostrar('depois')
}
filho.write('\x03')
await espera(300)
filho.write('\x03')
await espera(2500)
bruto = ''
filho.write("('voltou' + '=sim')\r")
await espera(2000)
mostrar('fim: o PowerShell continua')
filho.kill()
setTimeout(() => process.exit(0), 500)
