// "Solta a versão" (retro 29/11/2026, item 19): o ritual que era pedido à mão a cada versão, num comando.
// 1) confere que só docs/ mudou e que o docs/ESTADO.md já fala da versão nova; 2) sobe a versão no
// package.json e no lock; 3) `npm run check`; 4) `npm run dist` (instalador + atualização + limpeza);
// 5) grava o hash em release/SHA256.txt; 6) commit (package + docs já rastreados: um arquivo novo de outra
// sessão em docs/ não entra), tag vX.Y.Z e push.
// Falhou o check: volta o package.json e o lock e para. Nada é apagado.
// `--sem-entregar` (D115): faz tudo, mas não põe a versão na pasta que o Mãozinha instalado vigia, para ele não
// instalar sozinho. Para entregar depois: node scripts/preparar-atualizacao.mjs
// uso: node scripts/soltar-versao.mjs [patch|minor|major|X.Y.Z] [--qual] [--sem-push] [--sem-entregar] [--mensagem "..."]
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/

/** A versão seguinte. `passo`: patch, minor, major ou uma versão X.Y.Z maior que a atual. */
export function proximaVersao(atual, passo = 'patch') {
  const [, a, b, c] = (SEMVER.exec(atual) ?? []).map(Number)
  if (a === undefined) throw new Error(`versão atual inválida: ${atual}`)
  if (passo === 'patch') return `${a}.${b}.${c + 1}`
  if (passo === 'minor') return `${a}.${b + 1}.0`
  if (passo === 'major') return `${a + 1}.0.0`
  const [, x, y, z] = (SEMVER.exec(passo) ?? []).map(Number)
  if (x === undefined) throw new Error(`passo inválido: ${passo} (use patch, minor, major ou X.Y.Z)`)
  if (x * 1e6 + y * 1e3 + z <= a * 1e6 + b * 1e3 + c) throw new Error(`${passo} não é maior que ${atual}`)
  return passo
}

/** Arquivos mudados fora de docs/ (saída de `git status --porcelain`): impedem a versão. */
export function mudancasForaDeDocs(porcelain) {
  return porcelain
    .split('\n')
    .filter(Boolean)
    .map((l) => l.slice(3).replace(/^"|"$/g, ''))
    .filter((arq) => !arq.startsWith('docs/'))
}

/** O script do npm que monta o instalador: `dist` também entrega ao app instalado. */
export function scriptDoInstalador(entregar) {
  return entregar ? 'dist' : 'dist:sem-entregar'
}

/** Linha do SHA256.txt, no mesmo formato das anteriores (`<hash> *<arquivo>`). */
export function linhaHash(arquivo, bytes) {
  return `${createHash('sha256').update(bytes).digest('hex')} *${arquivo}`
}

function rodar(cmd, args, raiz) {
  // só o npm (npm.cmd) precisa do cmd.exe; o git vai direto, porque o cmd não põe aspas nos argumentos
  // e o "<e-mail>" do Co-Authored-By vira redirecionamento ("A sintaxe do comando está incorreta")
  const shell = process.platform === 'win32' && cmd === 'npm'
  const r = spawnSync(cmd, args, { cwd: raiz, stdio: 'inherit', shell })
  return r.status === 0
}

function saida(cmd, args, raiz) {
  return spawnSync(cmd, args, { cwd: raiz, encoding: 'utf8' }).stdout ?? ''
}

function main(argv) {
  const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const opcoes = { passo: 'patch', qual: false, push: true, entregar: true, mensagem: '' }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--qual') opcoes.qual = true
    else if (argv[i] === '--sem-push') opcoes.push = false
    else if (argv[i] === '--sem-entregar') opcoes.entregar = false
    else if (argv[i] === '--mensagem') opcoes.mensagem = argv[++i] ?? ''
    else opcoes.passo = argv[i]
  }
  const atual = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8')).version
  const nova = proximaVersao(atual, opcoes.passo)
  if (opcoes.qual) return console.log(nova)

  const fora = mudancasForaDeDocs(saida('git', ['status', '--porcelain'], raiz))
  if (fora.length) throw new Error(`há mudança fora de docs/ (commite antes): ${fora.join(', ')}`)
  if (!readFileSync(join(raiz, 'docs', 'ESTADO.md'), 'utf8').includes(nova)) {
    throw new Error(`docs/ESTADO.md ainda não fala da versão ${nova}: escreva o que ela traz e rode de novo`)
  }
  console.log(`versão ${atual} -> ${nova}`)
  if (!rodar('npm', ['version', nova, '--no-git-tag-version'], raiz)) throw new Error('npm version falhou')
  if (!rodar('npm', ['run', 'check'], raiz)) {
    rodar('git', ['checkout', '--', 'package.json', 'package-lock.json'], raiz)
    throw new Error('npm run check falhou: versão desfeita no package.json e no lock')
  }
  if (!rodar('npm', ['run', scriptDoInstalador(opcoes.entregar)], raiz)) throw new Error('npm run dist falhou (versão já está no package.json)')

  const arquivo = `Maozinha Setup ${nova}.exe`
  const instalador = join(raiz, 'release', arquivo)
  if (!existsSync(instalador)) throw new Error(`instalador não encontrado: ${instalador}`)
  const linha = linhaHash(arquivo, readFileSync(instalador))
  const hashes = join(raiz, 'release', 'SHA256.txt')
  if (!existsSync(hashes) || !readFileSync(hashes, 'utf8').includes(linha)) appendFileSync(hashes, `${linha}\n`)

  const titulo = `chore: version ${nova}${opcoes.mensagem ? ` with ${opcoes.mensagem}` : ''}`
  const corpo = 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>'
  if (!rodar('git', ['add', '-u', 'package.json', 'package-lock.json', 'docs'], raiz)) throw new Error('git add falhou')
  if (!rodar('git', ['commit', '-m', titulo, '-m', corpo], raiz)) throw new Error('git commit falhou')
  if (!rodar('git', ['tag', `v${nova}`], raiz)) throw new Error('git tag falhou')
  if (opcoes.push && !(rodar('git', ['push'], raiz) && rodar('git', ['push', 'origin', `v${nova}`], raiz))) {
    throw new Error('push falhou: commit e tag ficaram só locais')
  }
  console.log(`pronto: ${arquivo} (sha256 ${linha.slice(0, 12)}…), tag v${nova}${opcoes.push ? ', enviado' : ', sem push'}${opcoes.entregar ? '' : ', NÃO entregue ao app instalado'}`)
}

const executado = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (executado) {
  try {
    main(process.argv.slice(2))
  } catch (erro) {
    console.error(`PAROU: ${erro.message}`)
    process.exit(1)
  }
}
