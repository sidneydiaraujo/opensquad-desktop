import { describe, expect, it } from 'vitest'
import type { IndiceEtapa } from '../../../shared/ipcKanban'
import {
  caminhoDoConector,
  estadoDasEstacoes,
  geometria,
  largura,
  ordenar,
  trechoAceso,
  type EntradaTicket,
} from './layout'

const t = (num: number, etapa: IndiceEtapa, extra: Partial<EntradaTicket> = {}): EntradaTicket => ({
  num,
  etapa,
  agente: 0,
  alerta: false,
  bloqueado: etapa === 4,
  pilha: false,
  ...extra,
})

describe('largura por modo (proposta B)', () => {
  it('1 terminal: 640, 860 e 1240; varios terminais: so o normal alarga (1224)', () => {
    expect(largura('min', false)).toBe(640)
    expect(largura('normal', false)).toBe(860)
    expect(largura('normal', true)).toBe(1224)
    expect(largura('max', true)).toBe(1240)
  })
})

describe('modo normal: um trilho por card', () => {
  const g = geometria('normal', false, [t(1, 2), t(2, 4), t(3, 3, { alerta: true })], 0)

  it('as sete estacoes ficam entre o ticket e a borda, com o mesmo passo', () => {
    const xs = g.estacoes.map((e) => e.x)
    expect(xs[0]).toBe(158) // 16 + 284 / 2
    expect(xs[6]).toBe(702) // 860 - 16 - 284 / 2
    const passos = xs.slice(1).map((x, i) => x - (xs[i] ?? 0))
    expect(Math.max(...passos) - Math.min(...passos)).toBeLessThan(0.02) // os x saem arredondados a 2 casas
  })

  it('cada ticket vai para a estacao da etapa e uma linha de trilho de 52 px abaixo do anterior', () => {
    const a = g.tickets.get(1)
    const b = g.tickets.get(2)
    expect(a?.x).toBe(g.estacoes[2]?.x)
    expect(b?.x).toBe(g.estacoes[4]?.x)
    expect(a?.y).toBe(64)
    expect(b?.y).toBe(64 + 52) // o do bloqueio mora 52 px abaixo
    expect(a?.ty).toBe(64 + 38 + 6)
    expect(a?.tw).toBe((a?.x ?? 0) - 16)
  })

  it('o motivo do bloqueio (22 px) e o pedido de permissao (32 px) empurram o trilho seguinte', () => {
    const c = g.tickets.get(3)
    expect(c?.y).toBe(64 + 52 + 52 + 22)
    const g2 = geometria('normal', false, [t(1, 3, { alerta: true }), t(2, 2)], 0)
    expect(g2.tickets.get(2)?.y).toBe(64 + 52 + 32)
  })

  it('altura do mapa: no minimo 130; cresce com os trilhos', () => {
    expect(geometria('normal', false, [], 0).mh).toBe(130)
    expect(g.mh).toBeGreaterThan(130)
  })

  it('concluido voando para a pilha vai para o canto da regua e nao ocupa trilho', () => {
    const gp = geometria('normal', false, [t(1, 2), t(2, 6, { pilha: true })], 1)
    expect(gp.tickets.get(2)?.x).toBe(860 - 40)
    expect(gp.tickets.get(2)?.y).toBe(22)
    expect(gp.tickets.get(1)?.y).toBe(64)
    expect(gp.pilhaX).toBe(820)
  })

  it('o que fica perto da borda direita tem a linha extra puxada para dentro', () => {
    const gd = geometria('normal', false, [t(1, 6, { alerta: true })], 0)
    const p = gd.tickets.get(1)
    expect(p).toBeDefined()
    expect((p?.x ?? 0) - (p?.w ?? 0) / 2 + (p?.exx ?? 0) + (p?.exw ?? 0)).toBeLessThanOrEqual(860 - 8)
  })
})

describe('modo maximizado: cada etapa e uma coluna', () => {
  it('o ticket vira card de coluna (104 px) e empilha na mesma etapa', () => {
    const g = geometria('max', false, [t(1, 2), t(2, 2), t(3, 5)], 0)
    const a = g.tickets.get(1)
    const b = g.tickets.get(2)
    expect(a?.h).toBe(104)
    expect(a?.x).toBe(b?.x)
    expect((b?.y ?? 0) - (a?.y ?? 0)).toBe(104 + 8)
    expect(g.tickets.get(3)?.x).toBe(g.estacoes[5]?.x)
    expect(g.colunas).toHaveLength(7)
    expect(g.mh).toBeGreaterThanOrEqual(410)
  })

  it('"Ver os N concluidos" so aparece com mais concluidos do que cabem na coluna (2)', () => {
    const quase = geometria('max', false, [t(1, 6), t(2, 6)], 2)
    expect(quase.mais.on).toBe(false)
    const cheia = geometria('max', false, [t(1, 6), t(2, 6)], 7)
    expect(cheia.mais.on).toBe(true)
    expect(cheia.mais.y).toBe(60 + 12 + (104 + 8) * 2)
  })
})

describe('varios terminais', () => {
  it('os trilhos se agrupam por terminal, com um respiro de 4 px entre eles', () => {
    const ordem = ordenar([t(1, 1, { agente: 1 }), t(2, 1, { agente: 0 }), t(3, 1, { agente: 0 })], true)
    expect(ordem.map((x) => x.num)).toEqual([2, 3, 1])
    const g = geometria('normal', true, [t(1, 1, { agente: 1 }), t(2, 1, { agente: 0 }), t(3, 1, { agente: 0 })], 0)
    expect(g.tickets.get(2)?.y).toBe(64)
    expect(g.tickets.get(3)?.y).toBe(64 + 52)
    expect(g.tickets.get(1)?.y).toBe(64 + 52 + 52 + 4)
  })

  it('com um terminal so, a ordem e a de nascimento', () => {
    const ordem = ordenar([t(5, 1, { agente: 1 }), t(2, 1, { agente: 0 })], false)
    expect(ordem.map((x) => x.num)).toEqual([2, 5])
  })
})

describe('regua', () => {
  it('o trecho aceso vai da primeira estacao ate a do card em foco', () => {
    const g = geometria('normal', false, [t(1, 3)], 0)
    expect(trechoAceso(g, 3)).toBe((g.estacoes[3]?.x ?? 0) - (g.estacoes[0]?.x ?? 0))
    expect(trechoAceso(g, null)).toBe(0)
  })

  it('estacao ocupada, ja percorrida, em foco, com alerta e bloqueada', () => {
    const e = estadoDasEstacoes([t(1, 3, { alerta: true }), t(2, 4), t(3, 6, { pilha: true })], 3, false)
    expect(e[3]).toMatchObject({ n: 1, ocupada: true, passou: true, foco: true, alerta: true, bloqueada: false })
    expect(e[4]).toMatchObject({ ocupada: true, passou: false, bloqueada: true })
    expect(e[6]?.ocupada).toBe(false) // pilha nao conta fora do maximizado
    expect(e[1]).toMatchObject({ ocupada: false, passou: true })
    expect(estadoDasEstacoes([t(3, 6, { pilha: true })], 6, true)[6]?.ocupada).toBe(true)
  })
})

describe('conector pontilhado', () => {
  it('reto quando o botao esta embaixo da etiqueta; em cotovelo quando esta fora do trecho', () => {
    expect(caminhoDoConector({ bx: 300, by: 10, ly: -39, esq: 0, dir: 600 })).toEqual({ d: 'M300 10V-39', lx: 300 })
    const fora = caminhoDoConector({ bx: 900, by: 10, ly: -39, esq: 0, dir: 600 })
    expect(fora.lx).toBe(560) // preso a 40 px da borda da etiqueta
    expect(fora.d).toContain('Q')
    expect(fora.d.startsWith('M900 10V')).toBe(true)
    expect(fora.d.endsWith('V-39')).toBe(true)
  })
})
