import { describe, expect, it } from 'vitest'
import { desenharLuva, modeloPara, msAteMexer, PARADA, PERIODO, poseNoTempo, TAMANHO_PEQUENO } from './luva3d'

describe('poseNoTempo', () => {
  it('descansa em tres quartos nos primeiros 72% da volta', () => {
    expect(poseNoTempo(0)).toEqual({ graus: 0, salto: 0 })
    expect(poseNoTempo(PERIODO * PARADA - 1)).toEqual({ graus: 0, salto: 0 })
    expect(poseNoTempo(3000).graus).toBe(0)
  })

  it('no meio do giro: meia volta e o salto no ponto mais alto', () => {
    const meio = poseNoTempo(PERIODO * (PARADA + (1 - PARADA) / 2))
    expect(meio.graus).toBeCloseTo(180, 5)
    expect(meio.salto).toBeCloseTo(1, 5)
  })

  it('termina a volta em 360 graus, sem salto', () => {
    const fim = poseNoTempo(PERIODO - 0.001)
    expect(fim.graus).toBeCloseTo(360, 1)
    expect(fim.salto).toBeCloseTo(0, 2)
  })

  it('uma volta a cada 7 s: o mesmo instante, um periodo depois, e a mesma pose', () => {
    expect(PERIODO).toBe(7000)
    for (const ms of [0, 1234, 5100, 5600, 6500]) {
      expect(poseNoTempo(ms + PERIODO)).toEqual(poseNoTempo(ms))
      expect(poseNoTempo(ms + 5 * PERIODO).graus).toBeCloseTo(poseNoTempo(ms).graus, 6)
    }
  })

  it('o giro so cresce durante a volta (nunca volta atras)', () => {
    let antes = -1
    for (let ms = PERIODO * PARADA; ms < PERIODO; ms += 50) {
      const { graus } = poseNoTempo(ms)
      expect(graus).toBeGreaterThanOrEqual(antes)
      antes = graus
    }
  })
})

describe('msAteMexer', () => {
  it('no descanso diz quanto falta para o giro; girando, zero', () => {
    expect(msAteMexer(0)).toBeCloseTo(PERIODO * PARADA, 6)
    expect(msAteMexer(PERIODO * PARADA - 100)).toBeCloseTo(100, 6)
    expect(msAteMexer(PERIODO * PARADA)).toBe(0)
    expect(msAteMexer(PERIODO - 1)).toBe(0)
  })
})

describe('modeloPara', () => {
  it('acima de 24 px usa o modelo cheio', () => {
    expect(modeloPara(TAMANHO_PEQUENO + 1)).toEqual(modeloPara(64))
  })

  it('em 24 px ou menos os dedos abrem e engrossam; o polegar so engrossa', () => {
    const cheio = modeloPara(64).dedos
    for (const t of [24, 16]) {
      const pequeno = modeloPara(t).dedos
      expect(pequeno).toHaveLength(cheio.length)
      pequeno.forEach((d, i) => {
        const c = cheio[i]!
        expect(d.r).toBeGreaterThan(c.r)
        expect(Math.abs(d.x)).toBeGreaterThan(Math.abs(c.x))
        if (i === pequeno.length - 1) expect(d.a).toBe(c.a)
        else expect(Math.abs(d.a)).toBeGreaterThan(Math.abs(c.a))
      })
    }
  })
})

/** Todo numero que aparece no desenho (caminhos, gradientes, sombra) precisa ser finito. */
function numerosDe(d: ReturnType<typeof desenharLuva>): number[] {
  const deCaminhos = [...d.silhuetas, ...d.pecas.map((p) => p.d)].flatMap((c) => (c.match(/-?\d+(\.\d+)?|NaN|Infinity/g) ?? []).map(Number))
  const deDegrades = d.degrades.flatMap((g) => [g.x1, g.y1, g.x2, g.y2, ...g.paradas.map((p) => p.offset)])
  const deSombra = d.sombra ? [d.sombra.cx, d.sombra.rx, d.sombra.ry, d.sombra.opacidade] : []
  return [...deCaminhos, ...deDegrades, ...deSombra, d.contorno, d.linhaFina ?? 0]
}

describe('desenharLuva', () => {
  it.each([0, 90, 180, 270])('a %i graus sai com numeros finitos, nos tamanhos de uso', (graus) => {
    for (const tamanho of [16, 24, 30, 64, 96]) {
      for (const salto of [0, 1]) {
        const d = desenharLuva(tamanho, graus, salto)
        const nums = numerosDe(d)
        expect(nums.length).toBeGreaterThan(50)
        expect(nums.every(Number.isFinite)).toBe(true)
        expect(d.degrades).toHaveLength(7)
        expect(d.silhuetas).toHaveLength(6)
        expect(d.pecas.length).toBeGreaterThanOrEqual(6)
        expect(d.pecas.length).toBeLessThanOrEqual(7)
        // todo degrade usado pelas pecas existe, e o de cada tipo tem sempre a mesma quantidade de paradas
        const ids = new Set(d.degrades.map((g) => g.id))
        expect(d.pecas.every((p) => ids.has(p.degrade))).toBe(true)
        expect(d.degrades.map((g) => g.paradas.length)).toEqual([3, 2, 4, 4, 4, 4, 4])
      }
    }
  })

  it('so os tamanhos maiores ganham sombra no chao e linha fina', () => {
    expect(desenharLuva(16, 0, 0).sombra).toBeNull()
    expect(desenharLuva(24, 0, 0).sombra).toBeNull()
    expect(desenharLuva(30, 0, 0).sombra).not.toBeNull()
    expect(desenharLuva(24, 0, 0).linhaFina).toBeNull()
    expect(desenharLuva(30, 0, 0).linhaFina).not.toBeNull()
  })

  it('a sombra encolhe e clareia quando a mao sobe', () => {
    const chao = desenharLuva(64, 0, 0).sombra!
    const alto = desenharLuva(64, 0, 1).sombra!
    expect(alto.rx).toBeLessThan(chao.rx)
    expect(alto.opacidade).toBeLessThan(chao.opacidade)
  })

  it('de perfil (90 graus) a face da palma some e sobram 6 pecas; de frente sao 7', () => {
    const contagens = [0, 45, 90, 135, 180, 225, 270, 315].map((g) => desenharLuva(64, g, 0).pecas.length)
    expect(Math.max(...contagens)).toBe(7)
    expect(Math.min(...contagens)).toBeGreaterThanOrEqual(6)
  })

  it('e deterministico: o mesmo pedido, o mesmo desenho', () => {
    expect(desenharLuva(30, 123, 0.4)).toEqual(desenharLuva(30, 123, 0.4))
  })
})
