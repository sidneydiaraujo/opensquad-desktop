import { describe, expect, it } from 'vitest'
import { FOLGA } from '../../../../shared/lugar'
import { lugarDoTemplate } from './lugarDoTemplate'

const tamanho = { largura: 400, altura: 200 }

describe('lugarDoTemplate', () => {
  it('sem quadros, o centro do template fica no centro da vista', () => {
    expect(lugarDoTemplate({ x: 1000, y: 500 }, tamanho, [])).toEqual({ x: 800, y: 400 })
  })

  it('arredonda para pixel inteiro', () => {
    expect(lugarDoTemplate({ x: 10.6, y: 3.4 }, { largura: 1, altura: 1 }, [])).toEqual({ x: 10, y: 3 })
  })

  it('longe dos quadros, fica no centro', () => {
    const quadro = { x: 5000, y: 5000, largura: 600, altura: 400 }
    expect(lugarDoTemplate({ x: 1000, y: 500 }, tamanho, [quadro])).toEqual({ x: 800, y: 400 })
  })

  it('em cima de um quadro, vai para o lado livre sem encostar', () => {
    const quadro = { x: 700, y: 300, largura: 600, altura: 400 }
    const p = lugarDoTemplate({ x: 1000, y: 500 }, tamanho, [quadro])
    const encosta =
      p.x < quadro.x + quadro.largura + FOLGA &&
      quadro.x < p.x + tamanho.largura + FOLGA &&
      p.y < quadro.y + quadro.altura + FOLGA &&
      quadro.y < p.y + tamanho.altura + FOLGA
    expect(encosta).toBe(false)
  })
})
