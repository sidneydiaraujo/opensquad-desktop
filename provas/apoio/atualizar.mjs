// Estado `atualizar` (D69): a pasta de atualizacao da rodada (dentro de dados/) com um instalador de
// mentira da versao 9.9.9 e o pronta.json com o hash certo. O app da prova nunca chama o exe: anota
// em <saida>/instalou.json. Os quadros sao os do `demo`.
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export function prepararAtualizacao(saida) {
  const pasta = join(saida, 'dados', 'atualizacao')
  mkdirSync(pasta, { recursive: true })
  const conteudo = 'instalador de mentira'
  writeFileSync(join(pasta, 'Maozinha Setup 9.9.9.exe'), conteudo)
  const sha256 = createHash('sha256').update(conteudo).digest('hex')
  writeFileSync(join(pasta, 'pronta.json'), JSON.stringify({ versao: '9.9.9', arquivo: 'Maozinha Setup 9.9.9.exe', sha256 }))
  return { atualizacao: pasta }
}
