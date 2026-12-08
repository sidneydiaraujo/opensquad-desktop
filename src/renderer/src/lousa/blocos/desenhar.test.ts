import { describe, expect, it } from 'vitest'
import { caixaDesenhada, ehClique } from './desenhar'

describe('criar bloco desenhando', () => {
  it('arrasto para baixo e para a direita: a caixa entre os dois pontos', () => {
    expect(caixaDesenhada('forma', { x: 100, y: 50 }, { x: 400, y: 250 }, false)).toEqual({ x: 100, y: 50, largura: 300, altura: 200 })
  })
  it('arrasto para cima e para a esquerda tambem vale', () => {
    expect(caixaDesenhada('sticky', { x: 400, y: 300 }, { x: 150, y: 90 }, false)).toEqual({ x: 150, y: 90, largura: 250, altura: 210 })
  })
  it('caixa pequena demais sobe ao minimo do tipo, para o lado do arrasto', () => {
    expect(caixaDesenhada('frame', { x: 0, y: 0 }, { x: 50, y: 30 }, false)).toEqual({ x: 0, y: 0, largura: 240, altura: 160 })
    expect(caixaDesenhada('texto', { x: 500, y: 500 }, { x: 480, y: 490 }, false)).toEqual({ x: 380, y: 460, largura: 120, altura: 40 })
  })
  it('clique: tamanho padrao centrado no ponto', () => {
    expect(caixaDesenhada('sticky', { x: 300, y: 300 }, { x: 302, y: 301 }, true)).toEqual({ x: 200, y: 200, largura: 200, altura: 200 })
    expect(caixaDesenhada('frame', { x: 0, y: 0 }, { x: 0, y: 0 }, true)).toEqual({ x: -400, y: -250, largura: 800, altura: 500 })
  })
  it('clique com o texto: o canto fica no ponto clicado', () => {
    expect(caixaDesenhada('texto', { x: 120.4, y: 80.6 }, { x: 120, y: 80 }, true)).toEqual({ x: 120, y: 81, largura: 280, altura: 60 })
  })
  it('ate 6 px de tela e clique; passou disso, e arrasto', () => {
    expect(ehClique({ x: 10, y: 10 }, { x: 16, y: 4 })).toBe(true)
    expect(ehClique({ x: 10, y: 10 }, { x: 17, y: 10 })).toBe(false)
  })
})
