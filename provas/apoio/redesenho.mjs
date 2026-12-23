// Faz o papel do Claude trabalhando: escreve uma lista de arquivos citados e redesenha as mesmas linhas a cada 50 ms.
// uso: node redesenho.mjs <pasta do app> <pasta da api>
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [app, api] = process.argv.slice(2)
mkdirSync(join(app, 'docs', 'decisões'), { recursive: true })
mkdirSync(join(app, 'antigo'), { recursive: true })
writeFileSync(join(app, 'antigo', 'resumo.md'), '# velho\n')
writeFileSync(join(app, 'docs', 'resumo.md'), '# novo\n')
writeFileSync(join(app, 'docs', 'decisões', 'ação.md'), '# ação\n')
writeFileSync(join(app, 'docs', 'Plano geral do app.md'), '# plano\n')
writeFileSync(join(api, 'rotas.md'), '# rotas\n')

const linhas = [
  'Atualizei docs/plano/fatia-12.md agora',
  'Os arquivos ficam em docs:',
  '- resumo.md',
  '- Plano geral do app.md',
  'com acento: docs/decisões/ação.md',
  `outro projeto: ${join(api, 'rotas.md')}`,
  'nao existe: sumiu.md',
]
process.stdout.write('\x1b[2J')
let n = 0
setInterval(() => {
  n++
  process.stdout.write(`\x1b[H${linhas.map((l) => `\x1b[2K${l}`).join('\r\n')}\r\n\x1b[2Ktrabalhando ${n}\r\n`)
}, 50)
