import { describe, expect, it } from 'vitest'
import type { Bloco, Caixa } from '../../../../shared/blocos'
import { arrumar } from './arrumar'
import { alinharComOutros } from './guias'

const c = (x: number, y: number, largura = 100, altura = 50): Caixa => ({ x, y, largura, altura })
const bloco = (id: string, caixa: Caixa, tipo: 'sticky' | 'frame' = 'sticky'): Bloco =>
  ({ id, caixa, z: 0, rev: 0, origem: { de: 'usuario' }, cor: 'azul', ...(tipo === 'frame' ? { tipo, titulo: '' } : { tipo, texto: '' }) }) as Bloco
const caixas = (r: ReturnType<typeof arrumar>) => Object.fromEntries(r.map((x) => [x.id, x.caixa]))

describe('arrumar', () => {
  const tres = [bloco('a', c(0, 0)), bloco('b', c(130, 40, 60)), bloco('x', c(400, 10))]
  const ids = new Set(['a', 'b', 'x'])
  it('alinha pelas bordas e pelo meio; quem ja esta no lugar nao entra', () => {
    expect(caixas(arrumar(ids, tres, 'cima'))).toEqual({ b: c(130, 0, 60), x: c(400, 0) })
    expect(caixas(arrumar(ids, tres, 'direita')).a).toEqual(c(400, 0))
    expect(caixas(arrumar(ids, tres, 'centro')).b!.x).toBe(220)
  })
  it('mesmo vao entre os blocos, com as pontas paradas', () => {
    // 500 no total, 260 de blocos: vao de 120
    expect(caixas(arrumar(ids, tres, 'distribuir-h'))).toEqual({ b: c(220, 40, 60) })
    expect(arrumar(new Set(['a', 'b']), tres, 'distribuir-h')).toEqual([])
  })
  it('mesma largura usa a maior', () => expect(caixas(arrumar(ids, tres, 'mesma-largura'))).toEqual({ b: c(130, 40, 100) }))
  it('frame leva os de dentro, e o de dentro nao anda sozinho', () => {
    const blocos = [bloco('f', c(100, 100, 400, 300), 'frame'), bloco('d', c(150, 150)), bloco('z', c(0, 0))]
    expect(caixas(arrumar(new Set(['f', 'd', 'z']), blocos, 'esquerda'))).toEqual({ f: c(0, 100, 400, 300), d: c(50, 150) })
  })
})

describe('guias', () => {
  it('gruda no alinhamento mais perto e diz a linha', () => {
    const r = alinharComOutros(c(4, 200), [c(0, 0)], 6)
    expect([r.dx, r.dy]).toEqual([-4, 0])
    expect(r.guias).toContainEqual({ eixo: 'v', em: 0, de: 0, ate: 250 })
  })
  it('longe, nao mexe', () => expect(alinharComOutros(c(20, 200), [c(0, 0)], 6)).toEqual({ dx: 0, dy: 0, guias: [] }))
})
