// Liga um tema na tela (F1a): escreve cada token em `<html>` como `--<nome>`, marca `data-tema` e o
// `color-scheme` (barras de rolagem e campos nativos acompanham). Quem precisa reagir a troca (xterm e
// React Flow, na F1b) escuta por `aoMudarTema`.
import { CLARO } from './claro'
import { TOKENS_DO_TEMA, type NomeTema, type Tema } from './contrato'
import { ESCURO } from './escuro'
import { gravarTemaSalvo, lerTemaSalvo, TEMA_PADRAO } from './preferencias'

const TEMAS: Record<NomeTema, Tema> = { claro: CLARO, escuro: ESCURO }

let atual: NomeTema = TEMA_PADRAO
const ouvintes = new Set<(nome: NomeTema) => void>()

export function temaAtual(): NomeTema {
  return atual
}

/** Quem precisa reagir a uma troca de tema se registra aqui; devolve a funcao que cancela. */
export function aoMudarTema(fn: (nome: NomeTema) => void): () => void {
  ouvintes.add(fn)
  return () => ouvintes.delete(fn)
}

/** Escreve os tokens do tema em `<html>` (ou em `alvo`) e avisa os ouvintes. Nao guarda a escolha. */
export function aplicarTema(nome: NomeTema, alvo: HTMLElement = document.documentElement): void {
  const valores = TEMAS[nome]
  for (const token of TOKENS_DO_TEMA) alvo.style.setProperty(`--${token}`, valores[token])
  alvo.dataset.tema = nome
  alvo.style.colorScheme = nome === 'claro' ? 'light' : 'dark'
  atual = nome
  for (const fn of ouvintes) fn(nome)
}

/** Troca o tema agora e guarda a escolha neste PC (`lousa.tema`). */
export function trocarTema(nome: NomeTema): void {
  gravarTemaSalvo(nome)
  aplicarTema(nome)
}

/** Aplica o tema salvo (claro se nao houver). Chamado em `main.tsx` antes do primeiro render. */
export function aplicarTemaSalvo(): NomeTema {
  const nome = lerTemaSalvo()
  aplicarTema(nome)
  return nome
}
