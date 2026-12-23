import { describe, expect, it } from 'vitest'
import { lugarDoMenu } from './lugarDoMenu'

const janela = { largura: 1000, altura: 700 }
const menu = { largura: 200, altura: 240 }
const botao = (left: number, top: number) => ({ left, top, right: left + 60, bottom: top + 20 })

describe('lugarDoMenu', () => {
  it('embaixo do botao, pela borda pedida', () => {
    expect(lugarDoMenu(botao(300, 100), menu, janela, 'esquerda', 4)).toEqual({ x: 300, y: 124 })
    expect(lugarDoMenu(botao(300, 100), menu, janela, 'direita', 4)).toEqual({ x: 160, y: 124 })
  })
  it('perto do rodape, sobe', () => expect(lugarDoMenu(botao(300, 600), menu, janela, 'esquerda', 4)).toEqual({ x: 300, y: 356 }))
  it('nunca sai da janela', () => {
    expect(lugarDoMenu(botao(980, 100), menu, janela, 'esquerda', 4).x).toBe(792)
    expect(lugarDoMenu(botao(10, 100), menu, janela, 'direita', 4).x).toBe(8)
    expect(lugarDoMenu(botao(10, 150), menu, { largura: 1000, altura: 300 }, 'esquerda', 4).y).toBe(52)
    expect(lugarDoMenu(botao(10, 150), { largura: 200, altura: 900 }, janela, 'esquerda', 4).y).toBe(8)
  })
})
