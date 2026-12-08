import { describe, expect, it } from 'vitest'
import { FUNDO_DA_JANELA, TEMAS_DA_JANELA } from '../../../shared/tema'
import { CLARO } from './claro'
import { TEMAS_NOMES } from './contrato'
import { ESCURO } from './escuro'

// O main pinta a janela com FUNDO_DA_JANELA antes de a tela carregar (F1b): precisa ser o `chao` do tema.
describe('fundo da janela do Electron', () => {
  it('e o --chao de cada tema, senao a janela pisca numa cor e a tela vem em outra', () => {
    expect(FUNDO_DA_JANELA.claro.toLowerCase()).toBe(CLARO.chao.toLowerCase())
    expect(FUNDO_DA_JANELA.escuro.toLowerCase()).toBe(ESCURO.chao.toLowerCase())
  })

  it('os nomes de tema do main e da tela sao os mesmos', () => {
    expect([...TEMAS_DA_JANELA]).toEqual([...TEMAS_NOMES])
  })
})
