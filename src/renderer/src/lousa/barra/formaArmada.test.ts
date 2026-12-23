import { beforeEach, describe, expect, it } from 'vitest'
import { FORMAS } from '../../../../shared/blocos'
import { NOME_FORMA } from '../blocos/barra'
import { escolherForma, esquecerUltimaForma, FORMA_PADRAO, formaArmada, ultimaForma } from './formaArmada'

describe('escolher a forma antes de desenhar', () => {
  beforeEach(esquecerUltimaForma)

  it('o padrao e o retangulo', () => {
    expect(FORMA_PADRAO).toBe('retangulo')
    expect(formaArmada(null)).toBe('retangulo')
    expect(formaArmada(undefined, undefined)).toBe('retangulo')
  })
  it('a escolhida vale mais que a ultima', () => {
    expect(formaArmada('losango', 'elipse')).toBe('elipse')
    expect(formaArmada(null, 'cilindro')).toBe('cilindro')
  })
  it('sem escolha, vale a ultima', () => {
    expect(formaArmada('hexagono')).toBe('hexagono')
    expect(formaArmada('hexagono', null)).toBe('hexagono')
  })
  it('a escolhida vira a ultima', () => {
    expect(ultimaForma()).toBeNull()
    expect(escolherForma('elipse')).toBe('elipse')
    expect(ultimaForma()).toBe('elipse')
    escolherForma('paralelogramo')
    expect(ultimaForma()).toBe('paralelogramo')
  })
  it('as 16 formas tem nome na caixa', () => {
    expect(FORMAS).toHaveLength(16)
    for (const f of FORMAS) expect(NOME_FORMA[f]).toBeTruthy()
  })
})
