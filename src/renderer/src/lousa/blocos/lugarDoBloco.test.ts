import { describe, expect, it } from 'vitest'
import { lugarDoBloco } from './lugarDoBloco'

const quadro = { x: 0, y: 0, largura: 600, altura: 400 }
const cobre = (a: typeof quadro, b: typeof quadro): boolean =>
  a.x < b.x + b.largura && b.x < a.x + a.largura && a.y < b.y + b.altura && b.y < a.y + a.altura

describe('lugarDoBloco', () => {
  it('sem quadro embaixo, fica onde foi pedido', () => {
    const caixa = { x: 900, y: 100, largura: 200, altura: 200 }
    expect(lugarDoBloco('sticky', caixa, [quadro])).toEqual({ caixa, movida: false })
  })

  it('encostado no quadro, sem cobrir, tambem fica', () => {
    const caixa = { x: 610, y: 0, largura: 200, altura: 200 }
    expect(lugarDoBloco('texto', caixa, [quadro]).movida).toBe(false)
  })

  it('em cima de um quadro, sai para um lugar livre com o mesmo tamanho', () => {
    const caixa = { x: 200, y: 100, largura: 200, altura: 200 }
    const r = lugarDoBloco('forma', caixa, [quadro])
    expect(r.movida).toBe(true)
    expect(r.caixa.largura).toBe(200)
    expect(r.caixa.altura).toBe(200)
    expect(cobre(r.caixa, quadro)).toBe(false)
  })

  it('o frame fica onde foi desenhado, mesmo cercando um quadro', () => {
    const caixa = { x: -50, y: -50, largura: 800, altura: 600 }
    expect(lugarDoBloco('frame', caixa, [quadro])).toEqual({ caixa, movida: false })
  })
})
