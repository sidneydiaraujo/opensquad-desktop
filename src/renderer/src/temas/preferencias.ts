// Preferencias de tema da tela (F1a): qual tema (claro e o padrao) e, para quem ja usava o app antes do
// tema, se o terminal segue o tema ou continua na paleta escolhida a mao. Puro, sem tela: o que toca
// o armazenamento vai por `Guardar` (preferencia.ts) e cai no padrao se o navegador nao deixar.
import { armazemPadrao, type Guardar } from '../preferencia'
import type { NomeTema } from './contrato'
import { DESTAQUE_PADRAO, destaqueValido, type NomeDestaque } from './destaque'

export const CHAVE_TEMA = 'lousa.tema'
export const TEMA_PADRAO: NomeTema = 'claro'

/** Qualquer coisa que nao seja `claro` ou `escuro` (nada gravado, lixo, JSON) vale `claro`. */
export function temaDe(texto: string | null | undefined): NomeTema {
  return texto === 'escuro' ? 'escuro' : TEMA_PADRAO
}

export function lerTemaSalvo(armazem: Guardar | null = armazemPadrao()): NomeTema {
  try {
    return temaDe(armazem?.getItem(CHAVE_TEMA))
  } catch {
    return TEMA_PADRAO
  }
}

export function gravarTemaSalvo(nome: NomeTema, armazem: Guardar | null = armazemPadrao()): void {
  try {
    armazem?.setItem(CHAVE_TEMA, nome)
  } catch {
    // sem armazenamento: vale so ate fechar o app
  }
}

export const CHAVE_DESTAQUE = 'lousa.destaque'

/** Nome de destaque que existe vale ele; qualquer outra coisa (nada gravado, lixo, JSON) vale turquesa. */
export function destaqueDe(texto: string | null | undefined): NomeDestaque {
  return destaqueValido(texto) ?? DESTAQUE_PADRAO
}

export function lerDestaqueSalvo(armazem: Guardar | null = armazemPadrao()): NomeDestaque {
  try {
    return destaqueDe(armazem?.getItem(CHAVE_DESTAQUE))
  } catch {
    return DESTAQUE_PADRAO
  }
}

export function gravarDestaqueSalvo(nome: NomeDestaque, armazem: Guardar | null = armazemPadrao()): void {
  try {
    armazem?.setItem(CHAVE_DESTAQUE, nome)
  } catch {
    // sem armazenamento: vale so ate fechar o app
  }
}

/** Paleta do terminal: acompanha o tema da tela, ou e uma paleta que a pessoa escolheu a mao. */
export type PaletaDoTerminal = { modo: 'tema'; tema: NomeTema } | { modo: 'manual'; paleta: 'abyss' }

/**
 * Migra a `lousa.aparencia` que ja existe. Sem aparencia salva, ou com a paleta `lousa` (era o padrao e a
 * aparencia grava o campo mesmo quando so se muda a fonte: nao da para saber se foi escolha), o terminal
 * segue o tema. So `abyss` foi escolha de verdade e fica manual. JSON estragado ou campo estranho: segue.
 */
export function paletaDoTerminal(aparenciaSalva: string | null, tema: NomeTema): PaletaDoTerminal {
  const segue: PaletaDoTerminal = { modo: 'tema', tema }
  if (aparenciaSalva === null) return segue
  try {
    const lido: unknown = JSON.parse(aparenciaSalva)
    if (lido && typeof lido === 'object' && (lido as Record<string, unknown>).paleta === 'abyss') {
      return { modo: 'manual', paleta: 'abyss' }
    }
  } catch {
    // JSON estragado: o terminal segue o tema
  }
  return segue
}
