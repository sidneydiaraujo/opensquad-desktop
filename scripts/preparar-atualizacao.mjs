// D69: entrega a versao nova ao Mãozinha instalado neste PC. Quem chama: `npm run dist`, depois do
// instalador. Copia `release/Maozinha Setup X.exe` para %APPDATA%\lousa-ia\atualizacao e grava ao lado o
// pronta.json (versao, arquivo, sha256). O app instalado instala sozinho quando o PC ficar parado.
// Antes de copiar, tira da pasta o instalador e a tentativa de uma versao anterior.
// uso: node scripts/preparar-atualizacao.mjs
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const INSTALADOR = /^Maozinha Setup \d+\.\d+\.\d+\.exe$/

/** O pronta.json da versao, com o hash do instalador. Puro (recebe os bytes). */
export function prontaDe(versao, bytes) {
  return { versao, arquivo: `Maozinha Setup ${versao}.exe`, sha256: createHash('sha256').update(bytes).digest('hex') }
}

/**
 * Copia o instalador da versao e grava o pronta.json por ultimo (o app so ve a versao quando o exe ja
 * esta inteiro). Devolve o pronta.
 */
export function preparar({ raiz, versao, pastaDestino }) {
  const origem = join(raiz, 'release', `Maozinha Setup ${versao}.exe`)
  const bytes = readFileSync(origem)
  const pronta = prontaDe(versao, bytes)
  mkdirSync(pastaDestino, { recursive: true })
  for (const nome of readdirSync(pastaDestino)) {
    if ((INSTALADOR.test(nome) && nome !== pronta.arquivo) || nome === 'tentativa.json' || nome === 'pronta.json') {
      rmSync(join(pastaDestino, nome), { force: true })
    }
  }
  copyFileSync(origem, join(pastaDestino, pronta.arquivo))
  writeFileSync(join(pastaDestino, 'pronta.json'), JSON.stringify(pronta, null, 2))
  return pronta
}

const executado = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (executado) {
  const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const { version } = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8'))
  if (!process.env.APPDATA) throw new Error('APPDATA ausente: não sei onde fica o Mãozinha instalado')
  const pastaDestino = join(process.env.APPDATA, 'lousa-ia', 'atualizacao')
  const pronta = preparar({ raiz, versao: version, pastaDestino })
  console.log(`atualização ${pronta.versao} pronta em ${pastaDestino} (sha256 ${pronta.sha256.slice(0, 12)}…)`)
}
