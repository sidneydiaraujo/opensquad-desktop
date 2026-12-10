// Previa da pasta da conta nova (foto conta.png). So para mostrar: quem cria a pasta de verdade e o main
// (perfis/servico.ts, T1.8), que usa a mesma regra de sufixo (perfis/slug.ts). A tela nao importa o main,
// por isso a regra de 5 linhas e repetida aqui; se a do main mudar, esta muda junto.
import type { Provedor } from '../../../shared/model'

const TAMANHO_MAXIMO = 30

/** O prefixo da pasta de cada provedor no HOME (o main usa o mesmo em perfis/servico.ts). */
const PREFIXO_DA_PASTA: Record<Provedor, string> = { claude: '.claude-', codex: '.codex-', opencode: '.opencode-' }

/** "Trabalho Dev" -> "trabalho-dev": minusculas, sem acento, so [a-z0-9-], ate 30 caracteres. Vazio = nome invalido. */
export function sufixoDaConta(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, TAMANHO_MAXIMO)
    .replace(/-+$/, '')
}

/** O caminho que a conta vai ter, com `~` no lugar da pasta do usuario (a tela nao sabe qual e). */
export function pastaDaConta(provedor: Provedor, nome: string): string {
  return `~\\${PREFIXO_DA_PASTA[provedor]}${sufixoDaConta(nome) || '…'}`
}

/** A letra do selo dos quadros da conta: a primeira do nome, em maiuscula; null com o nome vazio. */
export function seloDaConta(nome: string): string | null {
  const primeira = nome.trim().charAt(0)
  return primeira === '' ? null : primeira.toLocaleUpperCase('pt-BR')
}
