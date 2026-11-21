// Estado `compartilhado` (D68): um "servidor" git --bare na pasta da rodada, a copia da conta Pessoal
// ja baixada e uma novidade no servidor que a copia ainda nao tem (o Mãozinha baixa ao abrir).
// Nada de rede nem de repositorio real: o origin da copia e a pasta do servidor.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const LOCAL = ['-c', 'user.email=prova@lousa', '-c', 'user.name=prova', '-c', 'core.autocrlf=false', '-c', 'commit.gpgsign=false']

function git(cwd, ...args) {
  return execFileSync('git', [...LOCAL, ...args], { cwd, encoding: 'utf8' })
}

/** Cria o servidor, a copia e a novidade. Devolve as pastas para o estado. */
export function prepararCompartilhado(saida) {
  const servidor = join(saida, 'compartilhado-servidor.git')
  const outra = join(saida, 'outra-pessoa')
  const pasta = join(saida, 'compartilhado', 'pessoal')
  mkdirSync(join(saida, 'compartilhado'), { recursive: true })
  git(saida, 'init', '-q', '--bare', '-b', 'main', servidor)
  git(saida, 'clone', '-q', servidor, outra)
  mkdirSync(join(outra, 'skills'), { recursive: true })
  writeFileSync(join(outra, 'LEIA-ME.md'), '# Conhecimento do time\n')
  writeFileSync(join(outra, 'skills', 'revisao.md'), '# Skill de revisao\n')
  git(outra, 'add', '-A')
  git(outra, 'commit', '-qm', 'docs: primeiras skills')
  git(outra, 'push', '-q', 'origin', 'main')
  git(join(saida, 'compartilhado'), 'clone', '-q', servidor, 'pessoal')
  // identidade e fim de linha locais na copia (o autocrlf do PC nao vale aqui)
  git(pasta, 'config', 'user.email', 'prova@lousa')
  git(pasta, 'config', 'user.name', 'prova')
  git(pasta, 'config', 'core.autocrlf', 'false')
  // a novidade que a copia ainda nao tem
  writeFileSync(join(outra, 'skills', 'nova.md'), '# Skill nova\n')
  git(outra, 'add', '-A')
  git(outra, 'commit', '-qm', 'docs: skill nova')
  git(outra, 'push', '-q', 'origin', 'main')
  return { servidor, compartilhado: pasta }
}

/** O estado: Pessoal com o repositorio ligado (a pasta na lateral) e um terminal da Principal na demo. */
export function estadoCompartilhado(base, demo, terminal, pastas) {
  return {
    ...base,
    perfis: { pessoal: { compartilhado: { url: 'https://dev.azure.com/prova/time/_git/conhecimento', pasta: pastas.compartilhado } } },
    repos: [demo, { id: 'rc', nome: 'pessoal', caminho: pastas.compartilhado, perfilPadraoId: 'pessoal', compartilhadoDe: 'pessoal' }],
    quadros: [terminal('t1', 'rd', 'principal', 40, 900)],
  }
}
