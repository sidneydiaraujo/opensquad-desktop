import { describe, expect, it } from 'vitest'
import { CLARO } from './claro'
import { ESCURO } from './escuro'
import { comporSobre, lerCor, razaoDeContraste } from './contraste'
import { PARES_CONTRASTE, TEMAS_NOMES, TOKENS_DO_TEMA, type NomeTema, type Tema } from './contrato'

const TEMAS: Record<NomeTema, Tema> = { claro: CLARO, escuro: ESCURO }

describe('lerCor', () => {
  it('le #rgb, #rrggbb, rgb() e rgba() com virgula', () => {
    expect(lerCor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 })
    expect(lerCor('#0E8F9B')).toEqual({ r: 14, g: 143, b: 155, a: 1 })
    expect(lerCor('rgb(1, 2, 3)')).toEqual({ r: 1, g: 2, b: 3, a: 1 })
    expect(lerCor(' rgba(40,36,25,.10) ')).toEqual({ r: 40, g: 36, b: 25, a: 0.1 })
  })

  it('recusa o que nao entende', () => {
    for (const ruim of ['', 'azul', '#12', '#12345', 'rgb(1,2)', 'rgb(300,0,0)', 'rgba(0,0,0,2)', 'color-mix(in srgb, red, blue)']) {
      expect(() => lerCor(ruim), ruim).toThrow()
    }
  })
})

describe('razaoDeContraste', () => {
  it('preto sobre branco e 21; mesma cor e 1', () => {
    expect(razaoDeContraste('#000', '#fff')).toBeCloseTo(21, 5)
    expect(razaoDeContraste('#fff', '#000')).toBeCloseTo(21, 5)
    expect(razaoDeContraste('#7A7D88', '#7A7D88')).toBeCloseTo(1, 5)
  })

  it('bate com casos conhecidos do WCAG', () => {
    expect(razaoDeContraste('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
    expect(razaoDeContraste('#7A7D88', '#F7F6F2')).toBeCloseTo(3.8, 1)
  })

  it('mistura cor com alfa sobre o fundo', () => {
    expect(comporSobre({ r: 0, g: 0, b: 0, a: 0.5 }, { r: 255, g: 255, b: 255, a: 1 })).toEqual({ r: 127.5, g: 127.5, b: 127.5, a: 1 })
    // preto a 50% sobre branco = cinza medio, igual ao cinza opaco
    expect(razaoDeContraste('rgba(0,0,0,0.5)', '#ffffff')).toBeCloseTo(razaoDeContraste('#808080', '#ffffff'), 1)
    // texto com alfa e misturado sobre o fundo
    expect(razaoDeContraste('rgba(255,255,255,0)', '#000000')).toBeCloseTo(1, 5)
  })

  it('fundo com alfa e misturado sobre a base', () => {
    const sobreBranco = razaoDeContraste('#000', 'rgba(0,0,0,0.5)', '#ffffff')
    const sobrePreto = razaoDeContraste('#000', 'rgba(0,0,0,0.5)', '#000000')
    expect(sobreBranco).toBeGreaterThan(5)
    expect(sobrePreto).toBeCloseTo(1, 5)
  })
})

describe('contrato de tema', () => {
  it('os dois temas tem exatamente os tokens do contrato, todos legiveis', () => {
    expect(TEMAS_NOMES).toEqual(['claro', 'escuro'])
    for (const nome of TEMAS_NOMES) {
      const tema = TEMAS[nome]
      expect(Object.keys(tema).sort(), nome).toEqual([...TOKENS_DO_TEMA].sort())
      for (const [token, valor] of Object.entries(tema)) {
        expect(valor.trim(), `${nome} ${token}`).not.toBe('')
        expect(valor, `${nome} ${token}`).not.toMatch(/#D97757/i)
      }
    }
  })

  it('nao ha par repetido nem par entre tokens que nao existem', () => {
    const chaves = PARES_CONTRASTE.map((p) => `${p.texto}|${p.fundo}|${p.sobre ?? ''}|${p.minimo}`)
    expect(new Set(chaves).size).toBe(chaves.length)
    for (const p of PARES_CONTRASTE) {
      for (const token of [p.texto, p.fundo, p.sobre ?? 'chao']) {
        expect(TOKENS_DO_TEMA).toContain(token)
      }
    }
  })

  for (const nome of TEMAS_NOMES) {
    describe(`pares de contraste no tema ${nome}`, () => {
      const tema = TEMAS[nome]
      for (const par of PARES_CONTRASTE) {
        const rotulo = `${par.texto} sobre ${par.fundo}${par.sobre ? ` (sobre ${par.sobre})` : ''} >= ${par.minimo}`
        it(rotulo, () => {
          const razao = razaoDeContraste(tema[par.texto], tema[par.fundo], tema[par.sobre ?? 'chao'])
          expect(razao, `${nome}: ${rotulo} deu ${razao.toFixed(2)}`).toBeGreaterThanOrEqual(par.minimo)
        })
      }
    })
  }
})
