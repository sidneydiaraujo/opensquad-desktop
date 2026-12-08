import { describe, expect, it } from 'vitest'
import { FUNDO_DA_JANELA, TEMAS_DA_JANELA } from '../../shared/tema'
import { EsquemaAparenciaJanela, fundoDaJanela, lerTemaDaJanela, textoDaAparenciaJanela } from './aparenciaJanela'

describe('EsquemaAparenciaJanela (canal app:aparenciaJanela)', () => {
  it('aceita so claro e escuro', () => {
    for (const tema of TEMAS_DA_JANELA) expect(EsquemaAparenciaJanela.parse({ tema })).toEqual({ tema })
  })

  it('recusa nome estranho, cor, caminho, vazio e tipo errado', () => {
    for (const bruto of [
      { tema: 'roxo' },
      { tema: '#ff0000' },
      { tema: 'C:\\Windows' },
      { tema: '' },
      { tema: 1 },
      {},
      undefined,
      'escuro',
    ]) {
      expect(EsquemaAparenciaJanela.safeParse(bruto).success, JSON.stringify(bruto)).toBe(false)
    }
  })

  it('descarta campo a mais (a tela nao manda cor nem caminho)', () => {
    expect(EsquemaAparenciaJanela.parse({ tema: 'claro', cor: '#000', caminho: 'C:\\x' })).toEqual({ tema: 'claro' })
  })
})

describe('lerTemaDaJanela', () => {
  it('le o que foi gravado, nos dois temas', () => {
    for (const tema of TEMAS_DA_JANELA) expect(lerTemaDaJanela(textoDaAparenciaJanela(tema))).toBe(tema)
  })

  it('arquivo ausente, estragado ou de outro formato vira claro', () => {
    for (const texto of [null, '', '{nao e json', '42', 'null', '{}', '{"tema":"roxo"}', '{"tema":1}']) {
      expect(lerTemaDaJanela(texto), String(texto)).toBe('claro')
    }
  })
})

describe('fundoDaJanela', () => {
  it('claro e escuro tem cores diferentes, em hexadecimal', () => {
    expect(fundoDaJanela('claro')).toBe(FUNDO_DA_JANELA.claro)
    expect(fundoDaJanela('escuro')).toBe(FUNDO_DA_JANELA.escuro)
    expect(fundoDaJanela('claro')).not.toBe(fundoDaJanela('escuro'))
    for (const tema of TEMAS_DA_JANELA) expect(fundoDaJanela(tema)).toMatch(/^#[0-9A-F]{6}$/)
  })
})
