import { describe, expect, it } from 'vitest'
import { escreverParaOs, quadrosPorExtenso, rotuloDaSelecao } from './envio'

// montarEnvio mudou para shared/digitar.ts (R4.22), com os testes dele

describe('quadrosPorExtenso', () => {
  it('singular e plural', () => {
    expect(quadrosPorExtenso(1)).toBe('1 quadro')
    expect(quadrosPorExtenso(3)).toBe('3 quadros')
  })
})

describe('barra de varios selecionados (F6a, foto varios.png)', () => {
  it('rotulo diz quantos estao selecionados', () => {
    expect(rotuloDaSelecao(2)).toBe('2 quadros selecionados')
    expect(rotuloDaSelecao(5)).toBe('5 quadros selecionados')
    expect(rotuloDaSelecao(1)).toBe('1 quadro selecionado')
  })

  it('dica do campo fala com os N', () => {
    expect(escreverParaOs(2)).toBe('Escrever para os 2')
    expect(escreverParaOs(12)).toBe('Escrever para os 12')
    expect(escreverParaOs(1)).toBe('Escrever para o quadro')
  })
})
