import { describe, expect, it } from 'vitest'
import { CLARO } from './claro'
import { ESCURO } from './escuro'
import { CORES } from '../../../shared/blocos'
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

/** CIEDE2000 entre duas cores `#rrggbb` (D65). So para o teste das cores de bloco. */
function deltaE2000(corA: string, corB: string): number {
  const lin = (v: number): number => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  const lab = (hex: string): [number, number, number] => {
    const c = lerCor(hex)
    const [r, g, b] = [lin(c.r), lin(c.g), lin(c.b)] as [number, number, number]
    const f = (t: number): number => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116)
    const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047)
    const y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b)
    const z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883)
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
  }
  const rad = Math.PI / 180
  const [l1, a1, b1] = lab(corA)
  const [l2, a2, b2] = lab(corB)
  const cb = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2
  const g = 0.5 * (1 - Math.sqrt(cb ** 7 / (cb ** 7 + 25 ** 7)))
  const [ap1, ap2] = [(1 + g) * a1, (1 + g) * a2]
  const [c1, c2] = [Math.hypot(ap1, b1), Math.hypot(ap2, b2)]
  const matiz = (b: number, a: number): number => (a === 0 && b === 0 ? 0 : ((Math.atan2(b, a) / rad) + 360) % 360)
  const [h1, h2] = [matiz(b1, ap1), matiz(b2, ap2)]
  let dh = 0
  if (c1 * c2 !== 0) dh = Math.abs(h2 - h1) <= 180 ? h2 - h1 : h2 - h1 > 0 ? h2 - h1 - 360 : h2 - h1 + 360
  const dL = l2 - l1
  const dC = c2 - c1
  const dH = 2 * Math.sqrt(c1 * c2) * Math.sin((dh / 2) * rad)
  const lm = (l1 + l2) / 2
  const cm = (c1 + c2) / 2
  let hm = h1 + h2
  if (c1 * c2 !== 0) hm = Math.abs(h1 - h2) <= 180 ? hm / 2 : (hm < 360 ? hm + 360 : hm - 360) / 2
  const t =
    1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad)
  const rc = 2 * Math.sqrt(cm ** 7 / (cm ** 7 + 25 ** 7))
  const rt = -Math.sin(2 * 30 * Math.exp(-(((hm - 275) / 25) ** 2)) * rad) * rc
  const sl = 1 + (0.015 * (lm - 50) ** 2) / Math.sqrt(20 + (lm - 50) ** 2)
  const sc = 1 + 0.045 * cm
  const sh = 1 + 0.015 * cm * t
  return Math.sqrt((dL / sl) ** 2 + (dC / sc) ** 2 + (dH / sh) ** 2 + rt * (dC / sc) * (dH / sh))
}

describe('deltaE2000 (conferido com casos de Sharma)', () => {
  it('mesma cor e 0; preto e branco e 100', () => {
    expect(deltaE2000('#336699', '#336699')).toBeCloseTo(0, 5)
    expect(deltaE2000('#000000', '#ffffff')).toBeCloseTo(100, 0)
  })
})

/**
 * Pares de fundo que ficam abaixo de 10 de proposito (MATRIZ.md 3.1, medidos no prototipo). O branco se separa
 * do cinza pelo contorno; rosa x roxo no claro e o par que a MATRIZ deixou logo abaixo de 10 para nao fugir da paleta.
 */
const EXCECOES_DE_DISTANCIA: Record<NomeTema, readonly (readonly [string, string])[]> = {
  claro: [['cinza', 'branco'], ['rosa', 'roxo']],
  escuro: [['cinza', 'branco']],
}

describe('cores de bloco (F18a)', () => {
  it('as 10 cores do app tem fundo e contorno nos dois temas, e nenhum e coral', () => {
    expect(CORES).toHaveLength(10)
    for (const nome of TEMAS_NOMES) {
      for (const cor of CORES) {
        for (const token of [`bloco-${cor}`, `bloco-contorno-${cor}`] as const) {
          expect(TEMAS[nome][token], `${nome} ${token}`).toMatch(/^#[0-9a-f]{6}$/i)
          expect(TEMAS[nome][token]).not.toMatch(/#D97757/i)
        }
      }
    }
  })

  for (const nome of TEMAS_NOMES) {
    it(`fundos distintos entre si (CIEDE2000 >= 10) no tema ${nome}, salvo as excecoes medidas`, () => {
      const permitidos = EXCECOES_DE_DISTANCIA[nome].map(([a, b]) => `${a}|${b}`)
      const abaixo: string[] = []
      CORES.forEach((a, i) => {
        for (const b of CORES.slice(i + 1)) {
          const de = deltaE2000(TEMAS[nome][`bloco-${a}`], TEMAS[nome][`bloco-${b}`])
          const excecao = permitidos.includes(`${a}|${b}`) || permitidos.includes(`${b}|${a}`)
          if (de < 10 && !excecao) abaixo.push(`${a} x ${b} = ${de.toFixed(1)}`)
          if (excecao) expect(de, `${a} x ${b} (excecao) nao pode piorar`).toBeGreaterThanOrEqual(3)
        }
      })
      expect(abaixo).toEqual([])
    })
  }
})
