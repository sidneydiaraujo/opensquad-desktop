import { describe, expect, it } from 'vitest'
import { buscarSecoes, normalizar, SECOES, secaoAberta } from './secoes'

const ids = (busca: string): string[] => buscarSecoes(busca).map((s) => s.id)

describe('normalizar', () => {
  it('tira acento e maiuscula', () => {
    expect(normalizar('  Atualização ')).toBe('atualizacao')
  })
})

describe('buscarSecoes', () => {
  it('busca vazia devolve todas, na ordem da foto', () => {
    expect(ids('')).toEqual(['aparencia', 'ambiente', 'contas', 'terminal', 'agentes', 'atalhos', 'atualizacao'])
    expect(ids('   ')).toHaveLength(SECOES.length)
  })

  it.each([
    ['tema', 'aparencia'],
    ['ESCURO', 'aparencia'],
    ['cor', 'aparencia'],
    ['atalho', 'atalhos'],
    ['ocultar', 'ambiente'],
    ['apresentação', 'ambiente'],
    ['versão', 'atualizacao'],
    ['versao', 'atualizacao'],
    ['fonte', 'terminal'],
    ['codex', 'contas'],
    ['gratis', 'contas'],
    ['compactar', 'agentes'],
    ['juntar', 'agentes'],
    ['time', 'agentes'],
    ['limiar', 'agentes'],
    ['ambar', 'agentes'],
    ['login', 'contas'],
    ['renomear', 'contas'],
    ['nova conta', 'contas'],
    ['cascadia', 'terminal'],
    ['paleta', 'terminal'],
    ['tamanho', 'terminal'],
    ['cor', 'terminal'],
    ['cor', 'contas'],
  ])('"%s" leva a %s', (busca, id) => {
    expect(ids(busca)).toContain(id)
  })

  it('casa pelo titulo e por pedaco de palavra', () => {
    expect(ids('aparen')).toEqual(['aparencia'])
    expect(ids('times')).toEqual(['agentes'])
  })

  it('"Juntar o time" e a pasta livre levam a uma secao so', () => {
    expect(ids('juntar o time')).toEqual(['agentes'])
    expect(ids('pasta livre')).toEqual(['contas'])
    expect(ids('entrelinha')).toEqual(['terminal'])
  })

  it('varios termos precisam casar todos', () => {
    expect(ids('tema escuro')).toEqual(['aparencia'])
    expect(ids('tema atalho')).toEqual([])
  })

  it('sem achado devolve lista vazia', () => {
    expect(ids('zzzz')).toEqual([])
  })
})

describe('secaoAberta', () => {
  it('mantem a atual se a busca a acha', () => {
    expect(secaoAberta('contas', buscarSecoes('conta'))).toBe('contas')
  })
  it('vai para a primeira achada se a atual saiu', () => {
    expect(secaoAberta('contas', buscarSecoes('atalho'))).toBe('atalhos')
  })
  it('sem achado fica onde estava', () => {
    expect(secaoAberta('contas', [])).toBe('contas')
  })
})
