// Investigacao da troca de esforco com o agente aberto (pedido de 22/11: "trocar como o VSCode, sem parar").
// ABRE UM CLAUDE DE VERDADE (conta Pessoal, ~/.claude-pessoal) na <pasta> ja confiada, com o --settings
// da Lousa (linha de status) e effortLevel "medium", sem --effort. Depois troca para "high" por um modo:
//   arquivo     : reescreve o arquivo do --settings (o Claude vigia esse arquivo? resposta: nao)
//   comando     : digita `/effort high` com ele parado (vale na hora; grava no settings da conta?)
//   trabalhando : o agente fica ~25 s num `sleep` e, no meio, digita `/effort high`
// Mostra o effort.level da linha de status antes e depois, e as chaves do settings.json da conta
// que mudaram; devolve esse arquivo ao texto de antes.
// uso: set ELECTRON_RUN_AS_NODE=1
//      node_modules\electron\dist\electron.exe provas\apoio\esforco-claude.mjs <pasta> <modo>
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const MODOS = ['arquivo', 'comando', 'trabalhando', 'seletor', 'sessao', 'modelo', 'rascunho']
const [pastaArg, modo = 'arquivo'] = process.argv.slice(2)
const pasta = pastaArg && resolve(pastaArg)
if (!pasta || !existsSync(pasta) || !MODOS.includes(modo)) {
  console.log(`uso: esforco-claude.mjs <pasta-confiada> <${MODOS.join('|')}>`)
  process.exit(2)
}
const pty = createRequire(import.meta.url)('node-pty')
const conta = join(homedir(), '.claude-pessoal')
const settingsConta = join(conta, 'settings.json')
const antes = existsSync(settingsConta) ? readFileSync(settingsConta, 'utf8') : null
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
const fimDaTela = (desde, n) =>
  limpo(saida.slice(desde))
    .split('\n')
    .filter((l) => l.trim())
    .slice(-n)
    .join('\n')

const painel = join(process.env.TEMP, `lousa-esforco-${process.pid}.json`)
const arqSettings = join(process.env.TEMP, `lousa-esforco-${process.pid}.settings.json`)
const statusLine = { type: 'command', command: `findstr "^" > "${painel.split('\\').join('/')}"` }
const gravar = (nivel) => writeFileSync(arqSettings, JSON.stringify({ statusLine, effortLevel: nivel }))
const nivelNoPainel = () => {
  try {
    const j = JSON.parse(readFileSync(painel, 'utf8'))
    return `${j.effort?.level ?? '(sem effort)'} · ${j.model?.id ?? ''}`
  } catch {
    return '(painel ainda nao rodou)'
  }
}
const digitar = async (texto) => {
  p.write(texto)
  await esperar(200)
  p.write(ENTER)
}

gravar('medium')
let saida = ''
const extra = ['trabalhando', 'sessao', 'rascunho'].includes(modo) ? ['--allowedTools', 'Bash(sleep:*)'] : []
const p = pty.spawn(exe, ['--settings', arqSettings, ...extra], { name: 'xterm-256color', cols: 120, rows: 40, cwd: pasta, env })
p.onData((d) => (saida += d))
await esperar(14000)
console.log('--- antes:', nivelNoPainel())

const marca = saida.length
if (modo === 'trabalhando') {
  await digitar('rode no bash exatamente: sleep 25 ; depois responda so: pronto')
  await esperar(9000)
  console.log('--- trabalhando, antes do /effort:', nivelNoPainel())
  await digitar('/effort high')
  await esperar(3000)
  console.log('--- tela 3 s depois do /effort:\n' + fimDaTela(marca, 8))
  await esperar(30000)
  console.log('--- fim do trabalho:', nivelNoPainel())
} else if (modo === 'sessao') {
  // com o agente trabalhando: seletor do /effort, 5x esquerda (vai ao low), 2x direita (high), `s`
  await digitar('rode no bash exatamente: sleep 25 ; depois responda so: pronto')
  await esperar(9000)
  console.log('--- trabalhando, antes:', nivelNoPainel())
  await digitar('/effort')
  await esperar(1500)
  for (let i = 0; i < 5; i++) {
    p.write(`${ESC}[D`)
    await esperar(80)
  }
  for (let i = 0; i < 2; i++) {
    p.write(`${ESC}[C`)
    await esperar(80)
  }
  p.write('s')
  await esperar(3000)
  console.log('--- tela 3 s depois do s:\n' + fimDaTela(marca, 6))
  await esperar(30000)
  console.log('--- fim do trabalho:', nivelNoPainel())
  await digitar('responda so: ok')
  await esperar(20000)
  console.log('--- na mensagem seguinte:', nivelNoPainel())
} else if (modo === 'rascunho') {
  // a sequencia da Lousa (agentes/esforcoAoVivo.ts) com um rascunho na caixa e o agente trabalhando
  const ate = async (texto, ms) => {
    const alvo = texto.replace(/\s+/g, '')
    for (let t = 0; t < ms; t += 100) {
      if (limpo(saida.slice(marca)).replace(/\s+/g, '').includes(alvo)) return true
      await esperar(100)
    }
    return false
  }
  await digitar('rode no bash exatamente: sleep 20 ; depois responda so: pronto')
  await esperar(6000)
  p.write('meu rascunho xyz')
  await esperar(500)
  p.write(String.fromCharCode(19))
  await esperar(150)
  p.write('/effort')
  console.log('--- menu do /effort:', await ate("Set the model's effort level", 2000))
  await esperar(150)
  p.write(ENTER)
  console.log('--- seletor:', await ate('to use this session only', 3000))
  for (let i = 0; i < 6; i++) {
    p.write(`${ESC}[D`)
    await esperar(60)
  }
  for (let i = 0; i < 2; i++) {
    p.write(`${ESC}[C`)
    await esperar(60)
  }
  p.write('s')
  console.log('--- confirmou so esta sessao:', await ate('(this session only)', 3000))
  await esperar(2500)
  console.log('--- tela depois:\n' + fimDaTela(marca, 5))
  await esperar(25000)
  console.log('--- fim:', nivelNoPainel())
  console.log('--- tela final:\n' + fimDaTela(marca, 5))
} else if (modo === 'modelo') {
  // seletor do /model: digita "sonnet" no filtro e mostra a tela (sem escolher nada)
  await digitar('/model')
  await esperar(2000)
  p.write('sonnet')
  await esperar(1500)
  console.log('--- tela do seletor de modelo:\n' + fimDaTela(marca, 22))
  p.write(String.fromCharCode(27))
  await esperar(500)
  p.write(String.fromCharCode(27))
  await esperar(1000)
} else if (modo === 'seletor') {
  // so abre o seletor do /effort (sem argumento) e mostra a tela: quais teclas ele oferece
  await digitar('/effort')
  await esperar(3000)
  console.log('--- tela do seletor:\n' + fimDaTela(marca, 20))
  p.write(String.fromCharCode(27))
  await esperar(1000)
} else {
  if (modo === 'arquivo') gravar('high')
  else await digitar('/effort high')
  await esperar(4000)
  console.log('--- logo depois da troca (sem mensagem):', nivelNoPainel())
  await digitar('responda so: ok')
  await esperar(25000)
  console.log('--- depois de uma mensagem:', nivelNoPainel())
}
console.log('--- tela:\n' + fimDaTela(marca, 14))
p.write(CTRL_C)
await esperar(500)
p.write(CTRL_C)
await esperar(1500)
try {
  p.kill()
} catch {
  /* ja saiu */
}
const depois = existsSync(settingsConta) ? readFileSync(settingsConta, 'utf8') : null
if (depois !== antes) {
  const a = antes ? JSON.parse(antes) : {}
  const d = depois ? JSON.parse(depois) : {}
  const chaves = [...new Set([...Object.keys(a), ...Object.keys(d)])].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(d[k]))
  console.log('--- settings.json da CONTA MUDOU nas chaves:', chaves.map((k) => `${k}: ${JSON.stringify(a[k])} -> ${JSON.stringify(d[k])}`).join(' | ') || '(so formatacao)')
  if (antes !== null) writeFileSync(settingsConta, antes)
  console.log('--- settings.json devolvido ao texto de antes')
} else console.log('--- settings.json da conta igual')
process.exit(0)
