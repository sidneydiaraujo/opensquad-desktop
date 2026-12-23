import { describe, expect, it } from 'vitest'
import { cantosArredondados, dobraDoPonto, pontoDaDobra, tracar, type PontaNaTela } from './caminho'
import { lugarDaPonta, pontoNaBorda, recuo } from './contorno'

const caixa = (cx: number, cy: number, largura = 100, altura = 60) => ({ cx, cy, largura, altura })
const bloco = (cx: number, cy: number, extra: Partial<PontaNaTela> = {}): PontaNaTela => ({ caixa: caixa(cx, cy), ...extra })
const solta = (x: number, y: number): PontaNaTela => ({ caixa: caixa(x, y, 0, 0), livre: true })

describe('contorno', () => {
  it('a seta encosta na forma, nao na caixa', () => {
    expect(pontoNaBorda(caixa(0, 0), 'direita')).toEqual({ x: 52, y: 0 })
    expect(pontoNaBorda(caixa(0, 0), 'cima', 0)).toEqual({ x: -50, y: -32 })
    expect(recuo('losango', 'cima', 0.5, 100, 60)).toBe(0)
    expect(recuo('losango', 'cima', 0.25, 100, 60)).toBe(15)
    expect(recuo('elipse', 'esquerda', 0, 100, 60)).toBe(50)
    expect(recuo('retangulo', 'cima', 0.1, 100, 60)).toBe(0)
  })

  it('soltar perto da borda prende; no miolo volta ao automatico; perto do meio do lado, gruda no meio', () => {
    expect(lugarDaPonta(caixa(0, 0), { x: 5, y: 5 })).toEqual({})
    expect(lugarDaPonta(caixa(0, 0), { x: 48, y: 1 })).toEqual({ lado: 'direita', em: 0.5 })
    expect(lugarDaPonta(caixa(0, 0), { x: -30, y: -29 })).toEqual({ lado: 'cima', em: 0.2 })
    expect(lugarDaPonta(caixa(0, 0), { x: -49, y: -27 }).em).toBeGreaterThan(0)
  })
})

describe('dobra', () => {
  it('vai e volta, e acompanha quando um bloco anda', () => {
    const [a, b] = [{ x: 0, y: 0 }, { x: 100, y: 0 }]
    const d = dobraDoPonto(a, b, { x: 50, y: 40 })!
    expect(d).toEqual({ ao: 0.5, fora: 40 })
    expect(pontoDaDobra(a, b, d)).toEqual({ x: 50, y: 40 })
    // o outro bloco desceu: a dobra gira junto e continua a 40 px da linha
    expect(pontoDaDobra(a, { x: 0, y: 100 }, d)).toEqual({ x: -40, y: 50 })
  })

  it('quase na reta, endireita; pontas no mesmo lugar nao dobram', () => {
    expect(dobraDoPonto({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 4 }, 9)).toBeNull()
    expect(dobraDoPonto({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 50, y: 4 })).toBeNull()
  })
})

describe('tracar', () => {
  it('sem dobra e sem lugar preso, o de sempre: sai do lado virado para o outro', () => {
    const t = tracar({ estilo: 'reto' }, bloco(0, 0), bloco(300, 0))
    expect([t.s, t.t]).toEqual([{ x: 52, y: 0 }, { x: 248, y: 0 }])
  })

  it('ponta presa fica onde foi posta; solta fica no ponto', () => {
    const t = tracar({ estilo: 'curvo' }, bloco(0, 0, { lado: 'cima', em: 0.25 }), solta(300, 80))
    expect(t.s).toEqual({ x: -25, y: -32 })
    expect(t.t).toEqual({ x: 300, y: 80 })
  })

  it('a linha passa pelo ponto puxado, em cada estilo', () => {
    const dobra = { ao: 0.5, fora: 100 }
    for (const estilo of ['reto', 'curvo'] as const) expect(tracar({ estilo, dobra }, bloco(0, 0), bloco(300, 0)).meio).toEqual({ x: 150, y: 100 })
    const c = tracar({ estilo: 'cotovelo', dobra: { ao: 0.25, fora: 0 } }, bloco(0, 0), bloco(400, 200))
    expect(c.meio).toEqual({ x: 100, y: 100 }) // o trecho do meio anda para x = 100
    expect(c.s.y).toBe(0)
    // puxada para fora, da a volta (em C) sem atravessar o bloco
    expect(tracar({ estilo: 'cotovelo', dobra: { ao: 1.5, fora: 0 } }, bloco(0, 0), bloco(400, 0)).t.x).toBe(452)
  })

  it('cantos arredondados nunca passam da metade do trecho', () => {
    expect(cantosArredondados([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 100 }])).toBe('M 0 0 L 5 0 Q 10 0 10 5 L 10 100')
  })
})
