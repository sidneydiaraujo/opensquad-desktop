import { describe, expect, it } from 'vitest'
import type { Guardar } from '../preferencia'
import { CHAVE_TEMA, gravarTemaSalvo, lerTemaSalvo, paletaDoTerminal, temaDe } from './preferencias'

function armazemDeTeste(inicial: Record<string, string> = {}): Guardar & { dados: Record<string, string> } {
  const dados = { ...inicial }
  return {
    dados,
    getItem: (k) => dados[k] ?? null,
    setItem: (k, v) => {
      dados[k] = v
    },
  }
}

describe('temaDe', () => {
  it('claro e o padrao; so "escuro" exato vira escuro', () => {
    expect(temaDe(null)).toBe('claro')
    expect(temaDe(undefined)).toBe('claro')
    expect(temaDe('')).toBe('claro')
    expect(temaDe('claro')).toBe('claro')
    expect(temaDe('escuro')).toBe('escuro')
    expect(temaDe('Escuro')).toBe('claro')
    expect(temaDe('dark')).toBe('claro')
    expect(temaDe('{"tema":"escuro"}')).toBe('claro')
  })
})

describe('lerTemaSalvo e gravarTemaSalvo', () => {
  it('le e grava na chave lousa.tema', () => {
    const a = armazemDeTeste()
    expect(lerTemaSalvo(a)).toBe('claro')
    gravarTemaSalvo('escuro', a)
    expect(a.dados[CHAVE_TEMA]).toBe('escuro')
    expect(CHAVE_TEMA).toBe('lousa.tema')
    expect(lerTemaSalvo(a)).toBe('escuro')
    gravarTemaSalvo('claro', a)
    expect(lerTemaSalvo(a)).toBe('claro')
  })

  it('sem armazenamento ou com armazenamento que quebra, vale o claro e nada lanca', () => {
    expect(lerTemaSalvo(null)).toBe('claro')
    expect(() => gravarTemaSalvo('escuro', null)).not.toThrow()
    const quebrado: Guardar = {
      getItem: () => {
        throw new Error('negado')
      },
      setItem: () => {
        throw new Error('negado')
      },
    }
    expect(lerTemaSalvo(quebrado)).toBe('claro')
    expect(() => gravarTemaSalvo('escuro', quebrado)).not.toThrow()
  })
})

describe('paletaDoTerminal', () => {
  const guardada = (paleta: unknown): string => JSON.stringify({ fonte: 'Consolas', tamanho: 16, entrelinha: 1.2, paleta })

  it('sem aparencia salva, o terminal segue o tema', () => {
    expect(paletaDoTerminal(null, 'claro')).toEqual({ modo: 'tema', tema: 'claro' })
    expect(paletaDoTerminal(null, 'escuro')).toEqual({ modo: 'tema', tema: 'escuro' })
  })

  it('paleta "lousa" (era o padrao) segue o tema', () => {
    expect(paletaDoTerminal(guardada('lousa'), 'claro')).toEqual({ modo: 'tema', tema: 'claro' })
    expect(paletaDoTerminal(guardada('lousa'), 'escuro')).toEqual({ modo: 'tema', tema: 'escuro' })
  })

  it('paleta "abyss" foi escolha de verdade e fica manual, nos dois temas', () => {
    expect(paletaDoTerminal(guardada('abyss'), 'claro')).toEqual({ modo: 'manual', paleta: 'abyss' })
    expect(paletaDoTerminal(guardada('abyss'), 'escuro')).toEqual({ modo: 'manual', paleta: 'abyss' })
  })

  it('aparencia sem o campo paleta, com paleta desconhecida ou so com a fonte segue o tema', () => {
    expect(paletaDoTerminal('{}', 'claro')).toEqual({ modo: 'tema', tema: 'claro' })
    expect(paletaDoTerminal('{"tamanho":12}', 'escuro')).toEqual({ modo: 'tema', tema: 'escuro' })
    expect(paletaDoTerminal(guardada('outra'), 'claro')).toEqual({ modo: 'tema', tema: 'claro' })
    expect(paletaDoTerminal(guardada(42), 'claro')).toEqual({ modo: 'tema', tema: 'claro' })
  })

  it('JSON estragado ou de outro formato segue o tema', () => {
    for (const ruim of ['', '{', 'abyss', 'null', '[]', '"abyss"', '42', '{"paleta":']) {
      expect(paletaDoTerminal(ruim, 'claro'), ruim).toEqual({ modo: 'tema', tema: 'claro' })
    }
  })
})
