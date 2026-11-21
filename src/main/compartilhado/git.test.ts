// Git de verdade contra um "servidor" --bare numa pasta temporaria: nada de rede nem repositorio real.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ambienteBase } from '../perfis/ambiente'
import { atualizar, classificarFalha, clonar, enviar, ErroDaCopia, gitDaConta, ler, lerStatus, resumoDoErro } from './git'

const AUTOR = { GIT_AUTHOR_NAME: 'Teste', GIT_AUTHOR_EMAIL: 't@exemplo.com', GIT_COMMITTER_NAME: 'Teste', GIT_COMMITTER_EMAIL: 't@exemplo.com' }
const ambiente = { ...ambienteBase(process.env), ...AUTOR }
const git = gitDaConta(ambiente)
let raiz = ''
let servidor = ''

function sh(cwd: string, ...args: string[]): string {
  return execFileSync('git', args, { cwd, env: { ...ambiente, LC_ALL: 'C' }, encoding: 'utf8' })
}

/** Outra pessoa da empresa: clona, muda um arquivo e envia. */
function outraPessoaEnvia(arquivo: string, texto: string): void {
  const pasta = mkdtempSync(join(raiz, 'outra-'))
  sh(pasta, 'clone', '-q', servidor, 'c')
  writeFileSync(join(pasta, 'c', arquivo), texto)
  sh(join(pasta, 'c'), 'add', '-A')
  sh(join(pasta, 'c'), 'commit', '-qm', `outra: ${arquivo}`)
  sh(join(pasta, 'c'), 'push', '-q', 'origin', 'HEAD')
}

beforeAll(() => {
  raiz = mkdtempSync(join(tmpdir(), 'maozinha-compartilhado-'))
  servidor = join(raiz, 'servidor.git')
  sh(raiz, 'init', '-q', '--bare', '-b', 'main', servidor)
  outraPessoaEnvia('LEIA-ME.md', 'skills da empresa\n')
})

afterAll(() => rmSync(raiz, { recursive: true, force: true }))

describe('copia do repositorio compartilhado (git de verdade)', () => {
  it('clona, le o estado, recebe novidades e envia com a frase', async () => {
    await clonar(git, servidor, raiz, 'minha')
    const minha = join(raiz, 'minha')
    expect(await ler(git, minha)).toEqual({ branch: 'main', alteracoes: [], atras: 0, aFrente: 0 })

    outraPessoaEnvia('skills.md', 'skill nova\n')
    expect(await atualizar(git, minha, false)).toBeNull()
    expect(readFileSync(join(minha, 'skills.md'), 'utf8')).toMatch(/^skill nova\r?\n$/)

    writeFileSync(join(minha, 'informacoes da equipe.md'), 'oi\n')
    expect((await ler(git, minha)).alteracoes).toEqual(['informacoes da equipe.md'])
    await enviar(git, minha, 'docs: informações da equipe')
    expect(await ler(git, minha)).toMatchObject({ alteracoes: [], aFrente: 0 })
    expect(sh(servidor, 'log', '-1', '--format=%s|%an', 'main').trim()).toBe('docs: informações da equipe|Teste')
  })

  it('com alteracao pendente, nao baixa e avisa', async () => {
    const minha = join(raiz, 'minha')
    outraPessoaEnvia('outro.md', 'x\n')
    writeFileSync(join(minha, 'rascunho.md'), 'meu\n')
    expect(await atualizar(git, minha, false)).toMatch(/envie suas alterações antes/)
    expect(await ler(git, minha)).toMatchObject({ atras: 1, alteracoes: ['rascunho.md'] })
  })

  it('servidor com novidades recusa o envio sem forcar; atualizar poe o seu commit por cima', async () => {
    const minha = join(raiz, 'minha')
    await expect(enviar(git, minha, 'docs: rascunho')).rejects.toThrow(/clique em Atualizar/)
    // o commit ficou guardado; atualizar faz o rebase e o envio seguinte sobe
    expect(await atualizar(git, minha, false)).toBeNull()
    await enviar(git, minha, 'nao usada')
    expect(sh(servidor, 'log', '-2', '--format=%s', 'main').trim().split('\n')).toEqual(['docs: rascunho', 'outra: outro.md'])
  })

  it('nada para enviar e erro claro', async () => {
    await expect(enviar(git, join(raiz, 'minha'), 'x')).rejects.toThrow('Nada para enviar')
  })

  it('servidor fora do ar vira "sem conexão"', async () => {
    const r = await git(raiz, ['ls-remote', 'https://127.0.0.1:9/repo.git'], false)
    expect(r.codigo).not.toBe(0)
    expect(classificarFalha(r.erro)).toBe('sem-conexao')
    const erro = await clonar(git, 'https://127.0.0.1:9/repo.git', raiz, 'fora').catch((e: unknown) => e)
    expect(erro).toBeInstanceOf(ErroDaCopia)
    expect((erro as ErroDaCopia).falha).toBe('sem-conexao')
  })
})

describe('leituras puras', () => {
  it('le a branch, atras, a frente e os arquivos', () => {
    expect(lerStatus('## main...origin/main [ahead 2, behind 3]\n M a.md\n?? "pasta/b c.md"\n')).toEqual({
      branch: 'main',
      alteracoes: ['a.md', 'pasta/b c.md'],
      atras: 3,
      aFrente: 2,
    })
    expect(lerStatus('## No commits yet on main\n')).toMatchObject({ branch: 'main' })
    expect(lerStatus('## HEAD (no branch)\n')).toMatchObject({ branch: null })
  })

  it('classifica login e erro comum, e resume a mensagem', () => {
    expect(classificarFalha('fatal: Authentication failed for https://dev.azure.com/x')).toBe('login')
    expect(classificarFalha('fatal: could not read Username for https://x: terminal prompts disabled')).toBe('login')
    expect(classificarFalha('fatal: repository not found')).toBe('erro')
    expect(resumoDoErro('\nfatal: repository not found\nmais')).toBe('repository not found')
  })
})
