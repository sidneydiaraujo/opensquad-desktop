// Liga um tema na tela (F1a): escreve cada token em `<html>` como `--<nome>`, marca `data-tema` e o
// `color-scheme` (barras de rolagem e campos nativos acompanham) e avisa o main (`app:aparenciaJanela`:
// a janela muda de cor e a proxima abertura ja nasce nela). Quem precisa reagir a troca (xterm e React
// Flow) escuta por `aoMudarTema`.
// Cor de destaque (F2): vale por cima do tema. Escreve so `--marca`, `--marca-hover` e `--marca-tx` (e
// `data-destaque`) e e reaplicada a cada troca de tema, porque o tom muda do claro para o escuro.
import { CLARO } from './claro'
import { TOKENS_DO_TEMA, type NomeTema, type Tema } from './contrato'
import { DESTAQUE_PADRAO, TOKENS_DESTAQUE, tonsDoDestaque, type NomeDestaque } from './destaque'
import { ESCURO } from './escuro'
import {
  CHAVE_DESTAQUE,
  destaqueDe,
  gravarDestaqueSalvo,
  gravarTemaSalvo,
  lerDestaqueSalvo,
  lerTemaSalvo,
  TEMA_PADRAO,
} from './preferencias'

const TEMAS: Record<NomeTema, Tema> = { claro: CLARO, escuro: ESCURO }

let atual: NomeTema = TEMA_PADRAO
let destaqueAtual: NomeDestaque = DESTAQUE_PADRAO
const ouvintes = new Set<(nome: NomeTema) => void>()

/** O main pinta o fundo da janela e guarda o tema; so o nome vai. Sem main (teste, navegador): nao faz nada. */
function avisarOMain(nome: NomeTema): void {
  try {
    void window.lousa.app.aparenciaJanela(nome).catch(() => undefined)
  } catch {
    // sem window.lousa: a tela vale sozinha
  }
}

export function temaAtual(): NomeTema {
  return atual
}

export function destaqueAtualNome(): NomeDestaque {
  return destaqueAtual
}

/** Quem precisa reagir a uma troca de tema se registra aqui; devolve a funcao que cancela. */
export function aoMudarTema(fn: (nome: NomeTema) => void): () => void {
  ouvintes.add(fn)
  return () => ouvintes.delete(fn)
}

/** Escreve os tres tons da marca do destaque atual, no tema atual, por cima dos que o tema acabou de por. */
function escreverDestaque(alvo: HTMLElement): void {
  const tons = tonsDoDestaque(destaqueAtual, atual)
  for (const token of TOKENS_DESTAQUE) alvo.style.setProperty(`--${token}`, tons[token])
  alvo.dataset.destaque = destaqueAtual
}

/** Escreve os tokens do tema em `<html>` (ou em `alvo`) e avisa os ouvintes e o main. Nao guarda a escolha. */
export function aplicarTema(nome: NomeTema, alvo: HTMLElement = document.documentElement): void {
  const valores = TEMAS[nome]
  atual = nome
  for (const token of TOKENS_DO_TEMA) alvo.style.setProperty(`--${token}`, valores[token])
  escreverDestaque(alvo)
  alvo.dataset.tema = nome
  alvo.style.colorScheme = nome === 'claro' ? 'light' : 'dark'
  avisarOMain(nome)
  for (const fn of ouvintes) fn(nome)
}

/** Troca o tema agora e guarda a escolha neste PC (`lousa.tema`). */
export function trocarTema(nome: NomeTema): void {
  gravarTemaSalvo(nome)
  aplicarTema(nome)
}

/** Pinta so a marca com este destaque (no tema que esta valendo). Nao guarda a escolha. */
export function aplicarDestaque(nome: NomeDestaque, alvo: HTMLElement = document.documentElement): void {
  destaqueAtual = nome
  escreverDestaque(alvo)
}

/** Troca o destaque agora e guarda a escolha neste PC (`lousa.destaque`). */
export function trocarDestaque(nome: NomeDestaque): void {
  gravarDestaqueSalvo(nome)
  aplicarDestaque(nome)
}

let ouvindoOutrasJanelas = false

/**
 * Mudou `lousa.destaque` no armazenamento (outra janela do app, ou a prova na janela, que dispara o evento
 * `storage` na mao): a tela segue o valor novo. Valor invalido ou apagado vale turquesa.
 */
function seguirOArmazenamento(): void {
  if (ouvindoOutrasJanelas || typeof window === 'undefined') return
  ouvindoOutrasJanelas = true
  window.addEventListener('storage', (e) => {
    if (e.key === CHAVE_DESTAQUE) aplicarDestaque(destaqueDe(e.newValue))
  })
}

/** Aplica o tema e o destaque salvos (claro e turquesa se nao houver). Chamado em `main.tsx` antes do primeiro render. */
export function aplicarTemaSalvo(): NomeTema {
  const nome = lerTemaSalvo()
  destaqueAtual = lerDestaqueSalvo()
  aplicarTema(nome)
  seguirOArmazenamento()
  return nome
}
