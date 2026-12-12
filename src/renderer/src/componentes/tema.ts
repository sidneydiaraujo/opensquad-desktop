// Aparencia do terminal (T15.1): fonte, tamanho, entrelinha e paleta, iguais para todos os
// quadros deste PC (preferencias.json do main, como a letra; preferencia do PC, nao da conta).
import type { ITheme } from '@xterm/xterm'
import { gravarPreferencia, lerPreferencia } from '../preferencias/loja'
import { CLARO } from '../temas/claro'
import type { NomeTema, Tema } from '../temas/contrato'
import { ESCURO } from '../temas/escuro'
import { paletaDoTerminal } from '../temas/preferencias'

export type NomeFonte = 'Cascadia Code' | 'Cascadia Mono' | 'Consolas'
/** A escolha em Ajustes: `seguir` (padrao) acompanha o tema da tela; `abyss` fica fixa. */
export type NomePaleta = 'seguir' | 'abyss'
/** O que o xterm de fato desenha: o tema da tela ou o Abyss. */
export type PaletaDoXterm = NomeTema | 'abyss'
export interface Aparencia {
  fonte: NomeFonte
  tamanho: number
  entrelinha: number
  paleta: NomePaleta
}

export const FONTES: readonly NomeFonte[] = ['Cascadia Code', 'Cascadia Mono', 'Consolas']
export const PALETAS: readonly NomePaleta[] = ['seguir', 'abyss']
export const TAMANHO_MENOR = 9
export const TAMANHO_MAIOR = 24
export const ENTRELINHA_MENOR = 1
export const ENTRELINHA_MAIOR = 1.6

export const APARENCIA_PADRAO: Aparencia = {
  fonte: 'Cascadia Code',
  tamanho: 14,
  entrelinha: 1.2,
  paleta: 'seguir',
}

const CHAVE = 'lousa.aparencia'

// As 16 cores ANSI do tema Abyss do VSCode (abyss-color-theme.json, "terminal.ansi*").
const ANSI_ABYSS = {
  black: '#111111',
  red: '#ff9da4',
  green: '#d1f1a9',
  yellow: '#ffeead',
  blue: '#bbdaff',
  magenta: '#ebbbff',
  cyan: '#99ffff',
  white: '#cccccc',
  brightBlack: '#333333',
  brightRed: '#ff7882',
  brightGreen: '#b8f171',
  brightYellow: '#ffe580',
  brightBlue: '#80baff',
  brightMagenta: '#d778ff',
  brightCyan: '#78ffff',
  brightWhite: '#ffffff',
} satisfies ITheme

// ANSI para fundo claro (F1b): o do Abyss some no branco. Cada cor passa de 3:1 sobre `term-bg` do claro
// (o `brightBlack` e o mais fraco de proposito: texto "apagado"); o xterm ainda sobe a 4,5:1 com
// `minimumContrastRatio`. `white` e `brightWhite` ficam cinzas, como no tema claro do VSCode.
const ANSI_CLARO = {
  black: '#22242B',
  red: '#B3261E',
  green: '#1B7040',
  yellow: '#8A5A00',
  blue: '#2D5FD3',
  magenta: '#8A3FB5',
  cyan: '#0B7480',
  white: '#575A66',
  brightBlack: '#6C6F7C',
  brightRed: '#C9362B',
  brightGreen: '#23813F',
  brightYellow: '#996A00',
  brightBlue: '#2563EB',
  brightMagenta: '#9D4FC9',
  brightCyan: '#0B8794',
  brightWhite: '#707483',
} satisfies ITheme

// ANSI para fundo escuro: as do Abyss, com o preto e o cinza claros o bastante para aparecer no cinza do tema.
const ANSI_ESCURO = {
  ...ANSI_ABYSS,
  black: '#3A3C44',
  brightBlack: '#8C8F9B',
} satisfies ITheme

/** Fundo, texto e cursor do terminal vem dos tokens `term-*` do tema (a mesma cor da area em volta). */
function doTema(t: Tema, ansi: ITheme, selecao: string): ITheme {
  return {
    ...ansi,
    background: t['term-bg'],
    foreground: t['term-tx'],
    cursor: t['term-tx'],
    cursorAccent: t['term-bg'],
    selectionBackground: selecao,
  }
}

const TEMAS: Record<PaletaDoXterm, ITheme> = {
  claro: doTema(CLARO, ANSI_CLARO, 'rgba(13, 131, 142, 0.28)'),
  escuro: doTema(ESCURO, ANSI_ESCURO, 'rgba(44, 197, 210, 0.32)'),
  // Abyss puro: fundo do editor, texto padrao do terminal escuro, cursor e selecao do editor.
  abyss: {
    ...ANSI_ABYSS,
    background: '#000c18',
    foreground: '#cccccc',
    cursor: '#ddbb88',
    cursorAccent: '#000c18',
    selectionBackground: '#770811',
  },
}

/** Qual paleta o terminal usa: a escolhida a mao (Abyss) vence; `seguir` acompanha o tema da tela. */
export function paletaEfetiva(escolha: NomePaleta, tema: NomeTema): PaletaDoXterm {
  return escolha === 'abyss' ? 'abyss' : tema
}

/** Fundo, texto, cursor, selecao e as 16 cores ANSI da paleta. */
export function temaDoXterm(paleta: PaletaDoXterm): ITheme {
  return TEMAS[paleta]
}

/** O xterm sobe sozinho qualquer letra que ficaria abaixo disto sobre o fundo (D87, texto 4,5:1). */
export const CONTRASTE_MINIMO_DO_TERMINAL = 4.5

/** A Cascadia pode nao estar instalada: a lista sempre termina em Consolas e monospace. */
export function familiaDaFonte(fonte: NomeFonte): string {
  return fonte === 'Consolas' ? 'Consolas, monospace' : `'${fonte}', Consolas, monospace`
}

const umDe = <T>(lista: readonly T[], valor: unknown, padrao: T): T =>
  lista.includes(valor as T) ? (valor as T) : padrao

const entre = (valor: unknown, menor: number, maior: number, padrao: number): number =>
  typeof valor === 'number' && valor >= menor && valor <= maior ? valor : padrao

/** Cada campo ruim volta ao padrao sozinho; JSON estragado volta tudo. */
export function aparenciaDe(texto: string | null): Aparencia {
  let salvo: Record<string, unknown>
  try {
    const lido: unknown = JSON.parse(texto ?? '{}')
    salvo = lido && typeof lido === 'object' ? (lido as Record<string, unknown>) : {}
  } catch {
    return APARENCIA_PADRAO
  }
  const p = APARENCIA_PADRAO
  return {
    fonte: umDe(FONTES, salvo.fonte, p.fonte),
    tamanho: entre(salvo.tamanho, TAMANHO_MENOR, TAMANHO_MAIOR, p.tamanho),
    entrelinha: entre(salvo.entrelinha, ENTRELINHA_MENOR, ENTRELINHA_MAIOR, p.entrelinha),
    // a preferencia antiga `lousa` (era o padrao) passa a `seguir`; so `abyss` foi escolha de verdade
    paleta: paletaDoTerminal(texto, 'claro').modo === 'manual' ? 'abyss' : 'seguir',
  }
}

export function lerAparencia(): Aparencia {
  try {
    return aparenciaDe(lerPreferencia(CHAVE))
  } catch {
    return APARENCIA_PADRAO
  }
}

const ouvintes = new Set<(a: Aparencia) => void>()

/** Os terminais abertos escutam aqui para mudar na hora, sem reabrir. */
export function aoMudarAparencia(fn: (a: Aparencia) => void): () => void {
  ouvintes.add(fn)
  return () => ouvintes.delete(fn)
}

export function guardarAparencia(a: Aparencia): void {
  try {
    gravarPreferencia(CHAVE, JSON.stringify(a))
  } catch {
    // sem como guardar (teste): vale so ate fechar
  }
  for (const fn of ouvintes) fn(a)
}
