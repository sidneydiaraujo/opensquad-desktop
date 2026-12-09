import { describe, expect, it } from 'vitest'
import { GAVETAS } from '../../lateral/gaveta'
import { BOTOES_GAVETA, criaBloco, ferramentaAtiva, GRUPOS } from './ferramentas'

const todas = GRUPOS.flat()

describe('barra de ferramentas', () => {
  it('tem os tres grupos do desenho, sem botao repetido', () => {
    expect(GRUPOS.map((g) => g.map((f) => f.id))).toEqual([
      ['selecionar', 'mover'],
      ['sticky', 'texto', 'forma', 'frame', 'templates'],
      ['desfazer', 'refazer'],
    ])
    expect(new Set(todas.map((f) => f.id)).size).toBe(todas.length)
  })
  it('so o modo atual fica aceso', () => {
    expect(ferramentaAtiva('mover', 'mover')).toBe(true)
    expect(ferramentaAtiva('selecionar', 'mover')).toBe(false)
    expect(ferramentaAtiva('selecionar', 'selecionar')).toBe(true)
    expect(ferramentaAtiva('sticky', 'selecionar')).toBe(false)
  })
  it('ferramenta de criar armada: so ela fica acesa, o modo apaga', () => {
    expect(ferramentaAtiva('forma', 'mover', 'forma')).toBe(true)
    expect(ferramentaAtiva('mover', 'mover', 'forma')).toBe(false)
    expect(ferramentaAtiva('texto', 'mover', 'forma')).toBe(false)
    expect(ferramentaAtiva('mover', 'mover', null)).toBe(true)
  })
  it('os quatro do meio criam bloco; os outros nao', () => {
    expect(todas.filter((f) => criaBloco(f.id)).map((f) => f.id)).toEqual(['sticky', 'texto', 'forma', 'frame'])
  })
  it('nenhuma dica promete atalho de uma letra que ainda nao existe', () => {
    for (const f of todas) expect(f.titulo).not.toMatch(/\((?!V\)|Ctrl)[A-Z]\)/)
  })
  it('os tres botoes do alto abrem as tres gavetas, na ordem do desenho, cada um com seu nome', () => {
    expect(BOTOES_GAVETA.map((b) => b.gaveta)).toEqual([...GAVETAS])
    expect(new Set(BOTOES_GAVETA.map((b) => b.titulo)).size).toBe(3)
  })
})
