import { afterEach, describe, expect, it, vi } from 'vitest'
import { CLARO } from '../temas/claro'
import { razaoDeContraste } from '../temas/contraste'
import { ESCURO } from '../temas/escuro'
import {
  APARENCIA_PADRAO,
  aoMudarAparencia,
  aparenciaDe,
  CONTRASTE_MINIMO_DO_TERMINAL,
  familiaDaFonte,
  guardarAparencia,
  lerAparencia,
  paletaEfetiva,
  PALETAS,
  temaDoXterm,
  type PaletaDoXterm,
} from './tema'

const ANSI = [
  'black',
  'red',
  'green',
  'yellow',
  'blue',
  'magenta',
  'cyan',
  'white',
  'brightBlack',
  'brightRed',
  'brightGreen',
  'brightYellow',
  'brightBlue',
  'brightMagenta',
  'brightCyan',
  'brightWhite',
] as const

const PALETAS_DO_XTERM: readonly PaletaDoXterm[] = ['claro', 'escuro', 'abyss']
const COR = /^(#[0-9a-f]{6}|rgba\(\d+, \d+, \d+, [\d.]+\))$/i

describe('temaDoXterm', () => {
  it.each(PALETAS_DO_XTERM)('%s tem fundo, texto, cursor, selecao e as 16 cores ANSI', (paleta) => {
    const tema = temaDoXterm(paleta)
    for (const cor of [...ANSI, 'background', 'foreground', 'cursor', 'selectionBackground'] as const) {
      expect(tema[cor], cor).toMatch(COR)
    }
  })

  it('abyss usa o fundo do VSCode; claro e escuro usam os tokens term-* do tema', () => {
    expect(temaDoXterm('abyss').background).toBe('#000c18')
    for (const [paleta, tema] of [
      ['claro', CLARO],
      ['escuro', ESCURO],
    ] as const) {
      const xterm = temaDoXterm(paleta)
      expect(xterm.background).toBe(tema['term-bg'])
      expect(xterm.foreground).toBe(tema['term-tx'])
      expect(xterm.cursor).toBe(tema['term-tx'])
    }
  })

  it('claro: texto 4,5:1 e toda cor ANSI (brightBlack inclusive) passa de 3:1 sobre o fundo', () => {
    const t = temaDoXterm('claro')
    expect(razaoDeContraste(t.foreground!, t.background!)).toBeGreaterThanOrEqual(CONTRASTE_MINIMO_DO_TERMINAL)
    for (const cor of ANSI) expect(razaoDeContraste(t[cor]!, t.background!), cor).toBeGreaterThanOrEqual(3)
    expect(razaoDeContraste(t.brightBlack!, t.background!)).toBeGreaterThanOrEqual(3)
  })

  it('escuro: texto 4,5:1 e toda cor ANSI, menos o preto puro, passa de 3:1 sobre o fundo', () => {
    const t = temaDoXterm('escuro')
    expect(razaoDeContraste(t.foreground!, t.background!)).toBeGreaterThanOrEqual(CONTRASTE_MINIMO_DO_TERMINAL)
    for (const cor of ANSI.filter((c) => c !== 'black')) {
      expect(razaoDeContraste(t[cor]!, t.background!), cor).toBeGreaterThanOrEqual(3)
    }
  })

  it('a selecao deixa o texto legivel: o texto sobre o fundo com a selecao por cima passa de 4,5:1', () => {
    for (const paleta of ['claro', 'escuro'] as const) {
      const t = temaDoXterm(paleta)
      expect(razaoDeContraste(t.foreground!, t.selectionBackground!, t.background!), paleta).toBeGreaterThanOrEqual(
        CONTRASTE_MINIMO_DO_TERMINAL,
      )
    }
  })
})

describe('paletaEfetiva', () => {
  it('seguir acompanha o tema da tela; abyss escolhido a mao vence nos dois temas', () => {
    expect(paletaEfetiva('seguir', 'claro')).toBe('claro')
    expect(paletaEfetiva('seguir', 'escuro')).toBe('escuro')
    expect(paletaEfetiva('abyss', 'claro')).toBe('abyss')
    expect(paletaEfetiva('abyss', 'escuro')).toBe('abyss')
  })

  it('o padrao e seguir o tema; as escolhas de Ajustes sao seguir e abyss', () => {
    expect(APARENCIA_PADRAO.paleta).toBe('seguir')
    expect([...PALETAS]).toEqual(['seguir', 'abyss'])
  })
})

describe('familiaDaFonte', () => {
  it('sempre termina em Consolas e monospace', () => {
    expect(familiaDaFonte('Cascadia Code')).toBe("'Cascadia Code', Consolas, monospace")
    expect(familiaDaFonte('Consolas')).toBe('Consolas, monospace')
  })
})

describe('aparenciaDe', () => {
  it('nada guardado ou JSON estragado volta ao padrao', () => {
    expect(aparenciaDe(null)).toEqual(APARENCIA_PADRAO)
    expect(aparenciaDe('{nao e json')).toEqual(APARENCIA_PADRAO)
    expect(aparenciaDe('42')).toEqual(APARENCIA_PADRAO)
  })

  it('valor ruim volta ao padrao so naquele campo', () => {
    const lido = aparenciaDe(JSON.stringify({ fonte: 'Comic Sans', tamanho: 30, entrelinha: 1.4, paleta: 'abyss' }))
    expect(lido).toEqual({ fonte: 'Cascadia Code', tamanho: 14, entrelinha: 1.4, paleta: 'abyss' })
    expect(aparenciaDe(JSON.stringify({ tamanho: 8 })).tamanho).toBe(14)
    expect(aparenciaDe(JSON.stringify({ tamanho: '16', paleta: 'roxa' }))).toEqual(APARENCIA_PADRAO)
  })

  it('a paleta antiga `lousa` (era o padrao) passa a seguir o tema; so abyss fica fixa', () => {
    expect(aparenciaDe(JSON.stringify({ ...APARENCIA_PADRAO, tamanho: 16, paleta: 'lousa' }))).toEqual({
      ...APARENCIA_PADRAO,
      tamanho: 16,
      paleta: 'seguir',
    })
    expect(aparenciaDe(JSON.stringify({ paleta: 'abyss' })).paleta).toBe('abyss')
    expect(aparenciaDe(JSON.stringify({ paleta: 'seguir' })).paleta).toBe('seguir')
  })

  it('valor bom passa inteiro', () => {
    const a = { fonte: 'Consolas', tamanho: 9, entrelinha: 1, paleta: 'abyss' } as const
    expect(aparenciaDe(JSON.stringify(a))).toEqual(a)
  })
})

describe('lerAparencia e guardarAparencia', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sem localStorage (teste) le o padrao e guardar ainda avisa os terminais', () => {
    expect(lerAparencia()).toEqual(APARENCIA_PADRAO)
    const recebido = vi.fn()
    const parar = aoMudarAparencia(recebido)
    const nova = { ...APARENCIA_PADRAO, paleta: 'abyss' } as const
    guardarAparencia(nova)
    parar()
    guardarAparencia(APARENCIA_PADRAO)
    expect(recebido).toHaveBeenCalledTimes(1)
    expect(recebido).toHaveBeenCalledWith(nova)
  })

  it('guarda e le de volta pela chave lousa.aparencia', () => {
    const salvo = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => salvo.get(k) ?? null,
      setItem: (k: string, v: string) => salvo.set(k, v),
    })
    const nova = { fonte: 'Cascadia Mono', tamanho: 16, entrelinha: 1.3, paleta: 'abyss' } as const
    guardarAparencia(nova)
    expect(salvo.has('lousa.aparencia')).toBe(true)
    expect(lerAparencia()).toEqual(nova)
  })
})
