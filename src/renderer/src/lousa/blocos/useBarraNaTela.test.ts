import { describe, expect, it } from 'vitest'
import { desvioDaBarra } from './useBarraNaTela'

const area = { esquerda: 0, direita: 1400 }
describe('desvioDaBarra', () => {
  it('no meio da tela nao mexe', () => expect(desvioDaBarra(700, 600, area)).toBe(0))
  it('perto da esquerda, para depois das ferramentas; perto da direita, antes da borda', () => {
    expect(150 - 300 + desvioDaBarra(150, 600, area)).toBe(74)
    expect(1350 + 300 + desvioDaBarra(1350, 600, area)).toBe(1388)
  })
  it('bloco fora da vista: a barra sai junto', () => {
    expect(desvioDaBarra(-40, 600, area)).toBe(0)
    expect(desvioDaBarra(1500, 600, area)).toBe(0)
  })
  it('janela mais estreita que a barra: vale o comeco dela', () => {
    expect(200 - 300 + desvioDaBarra(200, 600, { esquerda: 0, direita: 400 })).toBe(74)
  })
})
