import { describe, expect, it } from 'vitest'
import type { Guardar } from '../preferencia'
import {
  CHAVE_DESTAQUE,
  CHAVE_TEMA,
  destaqueDe,
  gravarDestaqueSalvo,
  gravarTemaSalvo,
  lerDestaqueSalvo,
  lerTemaSalvo,
  paletaDoTerminal,
  temaDe,
} from './preferencias'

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

describe('destaqueDe, lerDestaqueSalvo e gravarDestaqueSalvo', () => {
  it('turquesa e o padrao; so o nome exato de um dos seis vale', () => {
    expect(destaqueDe(null)).toBe('turquesa')
    expect(destaqueDe(undefined)).toBe('turquesa')
    expect(destaqueDe('')).toBe('turquesa')
    for (const nome of ['turquesa', 'azul', 'roxo', 'rosa', 'verde', 'grafite'] as const) expect(destaqueDe(nome)).toBe(nome)
    for (const ruim of ['Roxo', 'coral', 'purple', '{"cor":"roxo"}', ' roxo']) expect(destaqueDe(ruim), ruim).toBe('turquesa')
  })

  it('le e grava na chave lousa.destaque; valor invalido gravado vale turquesa', () => {
    const a = armazemDeTeste()
    expect(CHAVE_DESTAQUE).toBe('lousa.destaque')
    expect(lerDestaqueSalvo(a)).toBe('turquesa')
    gravarDestaqueSalvo('roxo', a)
    expect(a.dados[CHAVE_DESTAQUE]).toBe('roxo')
    expect(lerDestaqueSalvo(a)).toBe('roxo')
    a.dados[CHAVE_DESTAQUE] = 'lixo'
    expect(lerDestaqueSalvo(a)).toBe('turquesa')
  })

  it('nao mexe na chave do tema', () => {
    const a = armazemDeTeste()
    gravarDestaqueSalvo('azul', a)
    expect(a.dados[CHAVE_TEMA]).toBeUndefined()
    expect(lerTemaSalvo(a)).toBe('claro')
  })

  it('sem armazenamento ou com armazenamento que quebra, vale o turquesa e nada lanca', () => {
    expect(lerDestaqueSalvo(null)).toBe('turquesa')
    expect(() => gravarDestaqueSalvo('roxo', null)).not.toThrow()
    const quebrado: Guardar = {
      getItem: () => {
        throw new Error('negado')
      },
      setItem: () => {
        throw new Error('negado')
      },
    }
    expect(lerDestaqueSalvo(quebrado)).toBe('turquesa')
    expect(() => gravarDestaqueSalvo('roxo', quebrado)).not.toThrow()
  })
})
