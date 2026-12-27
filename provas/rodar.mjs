// Roda um cenario de prova na janela real da Lousa, escondida (ver provas/README.md).
// uso: node provas/rodar.mjs <cenario> [--sem-build] [opcoes do cenario, ex.: acumular]
// Cada rodada usa uma pasta de dados nova e uma copia nova da pasta de exemplo, em
// provas/saida/<cenario>-<data>/: o estado real e a pasta-demo original nunca mudam.
import { spawn, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { RODADAS_GUARDADAS, limpar } from '../scripts/limpeza.mjs'
import { iniciarSiteDeProva } from './apoio/site-de-prova.mjs'
import { estadoDe, prepararPastas } from './estados.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const RAIZ = resolve(AQUI, '..')
const PRAZO_MS = 12 * 60_000
/** Com o resultado ja gravado, quanto esperar o app sair sozinho antes de encerrar a arvore. */
const PRAZO_SAIR_MS = 30_000

const [nome, ...resto] = process.argv.slice(2)
const cenarios = readdirSync(join(AQUI, 'cenarios')).map((a) => a.replace(/\.js$/, ''))
if (!nome || !cenarios.includes(nome)) {
  console.error(`uso: node provas/rodar.mjs <cenario> [--sem-build] [opcoes]\ncenarios: ${cenarios.join(', ')}`)
  process.exit(2)
}

const arquivo = join(AQUI, 'cenarios', `${nome}.js`)
const fonteDoCenario = readFileSync(arquivo, 'utf8')
const tipoDeEstado = /^\/\/ estado: ([\w-]+)/m.exec(fonteDoCenario)?.[1] ?? 'demo'
// Fatia 46: `// depois-de-matar: <roteiro.js em provas/apoio>` faz a prova em duas fases: a 1 deixa parcial.json (prova.parcial) e
// o app e morto a forca (taskkill /f, sem fechar direito); a 2 abre de novo na MESMA pasta de dados e recebe a 1 em prova.dados.fase1
const depoisDeMatar = /^\/\/ depois-de-matar: ([\w.-]+)/m.exec(fonteDoCenario)?.[1] ?? null
const carimbo = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
const saida = join(AQUI, 'saida', `${nome}-${carimbo}`)
const dados = join(saida, 'dados')
const pastaDemo = join(saida, 'pasta-demo')

// R3.14: so as rodadas mais novas ficam (com esta, RODADAS_GUARDADAS)
limpar('provas', RODADAS_GUARDADAS - 1)

// a pasta de exemplo guarda .git e node_modules com outro nome (o git nao aceita guardar os dois)
cpSync(join(AQUI, 'pasta-demo'), pastaDemo, { recursive: true })
renameSync(join(pastaDemo, '_git'), join(pastaDemo, '.git'))
renameSync(join(pastaDemo, '_node_modules'), join(pastaDemo, 'node_modules'))

// arquivos-ver (D116): a pasta com o prototipo, o JSON, o CSV e um .env de mentira so entra nesta prova
if (nome === 'arquivos-ver') {
  const prototipo = join(pastaDemo, 'prototipo')
  cpSync(join(AQUI, 'apoio', 'arquivos-ver'), prototipo, { recursive: true })
  renameSync(join(prototipo, '_env'), join(prototipo, '.env'))
}

mkdirSync(dados, { recursive: true })
const extras = prepararPastas(tipoDeEstado, saida)
const opcoes = resto.filter((o) => o !== '--sem-build')
const estado = estadoDe(tipoDeEstado, { pastaDemo, casa: homedir(), ...extras }, opcoes)
writeFileSync(join(dados, 'estado.json'), JSON.stringify(estado, null, 2))
// quadro-site (CG-D2b): uma pagina de teste local, so em 127.0.0.1; o app a recebe por --site-de-prova e o cenario conhece a origem
const siteDeProva = nome === 'quadro-site' ? await iniciarSiteDeProva() : null
writeFileSync(
  join(saida, 'dados.json'),
  JSON.stringify({ pastaDemo, ...extras, apoio: join(AQUI, 'apoio'), opcoes, ...(siteDeProva ? { siteDeProva: siteDeProva.origem } : {}) }),
)

const rodar = (comando) => spawnSync(comando, { cwd: RAIZ, stdio: 'inherit', shell: true, timeout: PRAZO_MS })
if (!resto.includes('--sem-build') && rodar('npx electron-vite build').status !== 0) {
  await siteDeProva?.fechar()
  process.exit(1)
}

const resultado = join(saida, 'resultado.json')

/**
 * Roda o app e espera ele sair. Se o resultado ja foi gravado e o app nao sai em 30 s, ou se
 * passa do prazo, encerra a arvore de processos (Electron, PowerShell e claude.exe dos quadros):
 * o node-pty no Windows pode travar a saida com um terminal vivo (provas `time` e `git-conta`).
 */
function rodarApp(comando, matarQuandoExistir = null) {
  return new Promise((ok) => {
    const filho = spawn(comando, { cwd: RAIZ, stdio: 'inherit', shell: true })
    const inicio = Date.now()
    let resultadoDesde = null
    let encerrado = false
    const encerrarArvore = (motivo) => {
      encerrado = true
      console.error(`\n[rodar] ${motivo}: encerrando o app e os terminais dele (taskkill /T)`)
      spawnSync('taskkill', ['/pid', String(filho.pid), '/t', '/f'], { stdio: 'ignore' })
    }
    const relogio = setInterval(() => {
      if (encerrado) return
      if (matarQuandoExistir && existsSync(matarQuandoExistir)) return encerrarArvore('a prova pede o app morto a forca (fase 1)')
      if (resultadoDesde === null && existsSync(resultado)) resultadoDesde = Date.now()
      if (resultadoDesde !== null && Date.now() - resultadoDesde > PRAZO_SAIR_MS) encerrarArvore('o app nao saiu depois do resultado')
      else if (Date.now() - inicio > PRAZO_MS) encerrarArvore('passou do prazo')
    }, 1000)
    filho.on('exit', (codigo) => {
      clearInterval(relogio)
      ok({ status: codigo, encerrado })
    })
  })
}

console.log(`\ncenario ${nome} (estado ${tipoDeEstado}) -> ${saida}`)
// quadro-site: a tela nao fala com o servidor (CSP), entao o cenario pede o clique no link tirando a foto "6-antes-do-link"
// e o rodar.mjs, que ve o arquivo aparecer, avisa o servidor
const vigiaGatilho = siteDeProva
  ? setInterval(() => {
      if (!existsSync(join(saida, '6-antes-do-link.png'))) return
      clearInterval(vigiaGatilho)
      siteDeProva.disparar()
    }, 150)
  : null
const comandoDoApp = (roteiro) =>
  `node scripts/sem-run-as-node.mjs npx electron . --smoke "--user-data-dir=${dados}" "--cenario=${roteiro}" "--saida=${saida}"${siteDeProva ? ` "--site-de-prova=${siteDeProva.origem}"` : ''}`
const parcial = join(saida, 'parcial.json')
let smoke = await rodarApp(comandoDoApp(arquivo), depoisDeMatar ? parcial : null)
if (depoisDeMatar && existsSync(parcial)) {
  // a fase 1 morreu sem fechar; a 2 le o que ela viu em prova.dados.fase1 (o dados.json e lido na abertura)
  const dadosDaRodada = JSON.parse(readFileSync(join(saida, 'dados.json'), 'utf8'))
  writeFileSync(join(saida, 'dados.json'), JSON.stringify({ ...dadosDaRodada, fase1: JSON.parse(readFileSync(parcial, 'utf8')) }))
  console.log('\n--- fase 2: o app abre de novo na mesma pasta de dados')
  smoke = await rodarApp(comandoDoApp(join(AQUI, 'apoio', depoisDeMatar)))
} else if (depoisDeMatar) {
  console.log('\n(a fase 1 nao deixou parcial.json: a fase 2 nao rodou)')
}
if (siteDeProva) {
  clearInterval(vigiaGatilho)
  // o que o servidor viu do lado dele: a pagina foi mesmo pedida pelo app, e o gatilho do link chegou nela
  writeFileSync(join(saida, 'servidor.json'), JSON.stringify(siteDeProva.visto, null, 2))
  console.log(`\nservidor de prova (${siteDeProva.origem}): ${JSON.stringify(siteDeProva.visto)}`)
  await siteDeProva.fechar()
}
if (smoke.encerrado) console.log('(o app foi encerrado a forca pelo rodar.mjs)')
// 0xC0000409: o Electron as vezes cai AO SAIR, com os terminais do cenario ainda abertos (visto
// em `time` e `fatia8`, com e sem as mudancas de 27/10). O resultado ja foi gravado antes.
const CAIU_AO_SAIR = -1073740791
if (smoke.status === CAIU_AO_SAIR) console.log('(o app caiu ao sair, depois de gravar o resultado: confira o "ok" abaixo)')
console.log(`\n--- resultado (${resultado})`)
console.log(existsSync(resultado) ? readFileSync(resultado, 'utf8') : '(sem resultado: veja o log acima)')
const fotos = readdirSync(saida).filter((a) => a.endsWith('.png'))
if (fotos.length > 0) console.log(`fotos: ${fotos.join(', ')}`)
process.exit(smoke.status ?? 1)
