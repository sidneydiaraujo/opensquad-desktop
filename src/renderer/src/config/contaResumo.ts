// Textos do cartao de conta da janela de Configuracoes (F9b): so formatacao, sem tela. Puro.
import type { GitDaConta, StatusConta } from '../../../shared/model'

/** "O uso do Codex ainda não aparece": o painel de uso (linha de status) é do Claude; o Codex fica sem. */
export function semUsoNaConta(): string {
  return 'O uso do Codex ainda não aparece'
}

/** "sidney@x.com · Plano Max", "Logado" ou "Sem login": a linha sob o nome da conta. */
export function linhaDaConta(conta: StatusConta): string {
  const quem = conta.email ?? (conta.logado ? 'Logado' : 'Sem login')
  const plano = conta.plano ? conta.plano.charAt(0).toUpperCase() + conta.plano.slice(1) : null
  return plano ? `${quem} · Plano ${plano}` : quem
}

/** O "Git da conta" do cartao: quem assina os commits, ou que usa o git do PC. */
export function resumoDoGit(git: GitDaConta | undefined): string {
  if (!git) return 'Usa o do PC'
  const quem = git.email ?? git.nome
  if (!quem) return git.githubProprio ? 'Autor do PC · login próprio' : 'Usa o do PC'
  return git.githubProprio ? `${quem} · login próprio` : quem
}
