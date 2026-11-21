// O git do repositorio compartilhado (D68). Roda com o ambiente da conta dona (o login fica na gaveta
// dela, D42), sem shell e com argumentos fixos. Nunca --force: recusa do servidor vira mensagem.
import { execFile } from 'node:child_process'
import type { SaidaGit } from '../copias/git'

/** `interativo` = o clique do Sidney: o login da Microsoft pode abrir e o prazo e maior. */
export type GitDaCopia = (cwd: string, args: string[], interativo: boolean) => Promise<SaidaGit>

/** O runner real, com o ambiente da conta ja montado (`montarAmbiente`). */
export function gitDaConta(ambiente: Record<string, string>): GitDaCopia {
  return (cwd, args, interativo) =>
    new Promise((resolve) => {
      const env: Record<string, string> = { ...ambiente, GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' }
      // automatico: sem janela de login; sem VPN ou sem login, falha rapido e calado
      if (!interativo) env.GCM_INTERACTIVE = 'never'
      execFile(
        'git',
        ['-c', 'core.quotepath=false', ...args],
        { cwd, env, windowsHide: true, timeout: interativo ? 180_000 : 60_000, maxBuffer: 4_000_000, encoding: 'utf8' },
        (falha, stdout, stderr) => {
          if (falha && typeof falha.code !== 'number') {
            const motivo = falha.code === 'ENOENT' ? 'Git não encontrado' : falha.killed ? 'timed out' : falha.message
            resolve({ codigo: -1, saida: '', erro: motivo })
            return
          }
          resolve({ codigo: falha ? (falha.code as number) : 0, saida: stdout, erro: stderr })
        },
      )
    })
}

export interface LeituraCopia {
  branch: string | null
  alteracoes: string[]
  atras: number
  aFrente: number
}

const LIMITE_ALTERACOES = 200

/** Le `git status --porcelain=v1 --branch`. Puro. */
export function lerStatus(saida: string): LeituraCopia {
  const linhas = saida.split(/\r?\n/).filter((l) => l !== '')
  const cabeca = linhas[0]?.startsWith('## ') ? (linhas.shift() as string).slice(3) : ''
  const branch = cabeca.startsWith('No commits yet on ') ? cabeca.slice(18) : (cabeca.split('...')[0]?.split(' ')[0] ?? '')
  const atras = Number(/behind (\d+)/.exec(cabeca)?.[1] ?? 0)
  const aFrente = Number(/ahead (\d+)/.exec(cabeca)?.[1] ?? 0)
  const alteracoes = linhas.map((l) => l.slice(3).replace(/^"(.*)"$/, '$1')).slice(0, LIMITE_ALTERACOES)
  return { branch: branch && branch !== 'HEAD' ? branch : null, alteracoes, atras, aFrente }
}

export type Falha = 'sem-conexao' | 'login' | 'erro'

/** O que deu errado numa conversa com o servidor, pela mensagem do git (LC_ALL=C). Puro. */
export function classificarFalha(erro: string): Falha {
  if (/Authentication failed|could not read (Username|Password)|terminal prompts disabled|HTTP 40[13]|Logon failed/i.test(erro)) return 'login'
  if (/Could not resolve host|Failed to connect|Couldn't connect|Connection (timed out|refused|reset)|timed out|unable to access|Network is unreachable|SSL|schannel/i.test(erro))
    return 'sem-conexao'
  return 'erro'
}

/** Primeira linha util do erro do git, para a tela. Puro. */
export function resumoDoErro(erro: string): string {
  const linha = erro
    .split(/\r?\n/)
    .map((l) => l.replace(/^(fatal|error|remote|hint):\s*/i, '').trim())
    .find((l) => l !== '')
  return (linha ?? 'O git não respondeu').slice(0, 300)
}

export class ErroDaCopia extends Error {
  constructor(
    readonly falha: Falha,
    mensagem: string,
  ) {
    super(mensagem)
  }
}

function falhou(r: SaidaGit): ErroDaCopia {
  const falha = classificarFalha(r.erro)
  if (falha === 'sem-conexao') return new ErroDaCopia(falha, 'Sem conexão com o servidor (a VPN está ligada?)')
  if (falha === 'login') return new ErroDaCopia(falha, 'Login pendente: clique em Atualizar para entrar com a conta')
  return new ErroDaCopia(falha, resumoDoErro(r.erro))
}

async function exigir(git: GitDaCopia, cwd: string, args: string[], interativo: boolean): Promise<SaidaGit> {
  const r = await git(cwd, args, interativo)
  if (r.codigo !== 0) throw falhou(r)
  return r
}

/** `git clone` da copia. `pai` ja existe; `nome` e a pasta que nasce dentro dele. */
export async function clonar(git: GitDaCopia, url: string, pai: string, nome: string): Promise<void> {
  await exigir(git, pai, ['clone', '--', url, nome], true)
}

export async function ler(git: GitDaCopia, pasta: string): Promise<LeituraCopia> {
  const r = await exigir(git, pasta, ['status', '--porcelain=v1', '--branch', '--untracked-files=all'], false)
  return lerStatus(r.saida)
}

/** Busca as novidades e, com a copia limpa, traz para a pasta. Devolve o aviso, ou null se veio tudo. */
export async function atualizar(git: GitDaCopia, pasta: string, interativo: boolean): Promise<string | null> {
  await exigir(git, pasta, ['fetch', '--quiet', '--prune', 'origin'], interativo)
  const antes = await ler(git, pasta)
  if (antes.atras === 0) return null
  if (antes.alteracoes.length > 0) return 'Há novidades no servidor: envie suas alterações antes de atualizar'
  if (antes.aFrente === 0) {
    await exigir(git, pasta, ['merge', '--ff-only', '@{u}'], false)
    return null
  }
  // commits seus que ainda nao subiram: vao para cima das novidades; conflito volta tudo como estava
  const r = await git(pasta, ['rebase', '@{u}'], false)
  if (r.codigo === 0) return null
  await git(pasta, ['rebase', '--abort'], false)
  return 'Suas alterações e as do servidor mexem nas mesmas linhas: resolva na pasta antes de enviar'
}

/** Commit de tudo (se houver) com a frase do Sidney e push para a branch atual. Nunca --force. */
export async function enviar(git: GitDaCopia, pasta: string, frase: string): Promise<void> {
  const antes = await ler(git, pasta)
  if (!antes.branch) throw new ErroDaCopia('erro', 'A pasta não está numa branch: abra um terminal nela e confira')
  if (antes.alteracoes.length > 0) {
    await exigir(git, pasta, ['add', '--all'], false)
    await exigir(git, pasta, ['commit', '--quiet', '-m', frase], false)
  } else if (antes.aFrente === 0) {
    throw new ErroDaCopia('erro', 'Nada para enviar')
  }
  const r = await git(pasta, ['push', 'origin', `HEAD:refs/heads/${antes.branch}`], true)
  if (r.codigo === 0) return
  if (/\[rejected\]|non-fast-forward|fetch first/i.test(r.erro)) {
    throw new ErroDaCopia('erro', 'O servidor tem novidades: clique em Atualizar e envie de novo')
  }
  if (/protected|TF402455|pull request/i.test(r.erro)) {
    throw new ErroDaCopia('erro', `O servidor recusou o envio direto nesta branch: ${resumoDoErro(r.erro)}`)
  }
  throw falhou(r)
}
