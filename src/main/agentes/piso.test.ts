import { describe, expect, it } from 'vitest'
import { aoCompactar, aoLerTokens, PISO_NOVO, type EstadoPiso } from './piso'

const ler = (e: EstadoPiso, ...tokens: number[]): EstadoPiso => tokens.reduce(aoLerTokens, e)

describe('parte fixa do contexto', () => {
  it('a 1a leitura depois de abrir e a parte fixa; as seguintes nao mudam', () => {
    expect(ler(PISO_NOVO, 41_000, 60_000, 93_000)).toMatchObject({ fixo: 41_000, ultimo: 93_000 })
  })

  it('sem dado (0) nao conta como 1a leitura', () => {
    expect(ler(PISO_NOVO, 0, 41_000).fixo).toBe(41_000)
  })

  // numeros de 07/12: compactou com ~120 mil, a 1a chamada depois veio com 68 mil
  it('depois do compactar, a 1a leitura nova vira a parte fixa', () => {
    const compactou = aoCompactar(ler(PISO_NOVO, 41_000, 120_000))
    expect(ler(compactou, 120_000).fixo).toBe(41_000) // a linha de status repetiu o valor velho
    expect(ler(compactou, 120_000, 68_635, 83_000)).toMatchObject({ fixo: 68_635, ultimo: 83_000, esperando: false })
  })

  it('compactar cedo pode deixar a conversa maior que antes: vale mesmo assim', () => {
    expect(ler(aoCompactar(ler(PISO_NOVO, 41_000, 60_000)), 64_000).fixo).toBe(64_000)
  })

  it('queda para menos da metade sem o gancho (um /clear): recomeca dali', () => {
    expect(ler(PISO_NOVO, 41_000, 130_000, 30_000).fixo).toBe(30_000)
    expect(ler(PISO_NOVO, 41_000, 130_000, 70_000).fixo).toBe(41_000)
  })
})
