import { describe, expect, it } from 'vitest'
import { documentoVazio, type Bloco } from '../../../../shared/blocos'
import { aplicarOps } from '../../../../shared/blocos/ops'
import { mesclarOps, montarNosDeBlocos, type AcoesBloco } from './nosDeBlocos'

const acoes: AcoesBloco = { salvarTexto: () => undefined }
const sticky = (id: string, z: number, x = 0): Bloco => ({
  id, tipo: 'sticky', caixa: { x, y: 0, largura: 100, altura: 80 }, z, rev: 0, origem: { de: 'usuario' }, texto: id, cor: 'amarelo',
})
const ao = <T,>(l: T[], i: number): T => {
  const x = l[i]
  if (x === undefined) throw new Error(`falta o item ${i}`)
  return x
}
const docCom = (...blocos: Bloco[]) => ({ ...documentoVazio(), blocos })

describe('montarNosDeBlocos', () => {
  it('ordena por z e deixa tudo abaixo dos quadros', () => {
    const nos = montarNosDeBlocos(docCom(sticky('b', 5), sticky('a', 1), sticky('c', 3)), acoes)
    expect(nos.map((n) => n.id)).toEqual(['a', 'c', 'b'])
    expect(nos.every((n) => n.type === 'bloco' && (n.zIndex ?? 0) < -1000)).toBe(true)
    expect(ao(nos, 0).zIndex).toBeLessThan(ao(nos, 2).zIndex ?? 0)
  })

  it('o no leva a caixa do bloco e o bloco inteiro arrasta (sem dragHandle)', () => {
    const no = ao(montarNosDeBlocos(docCom(sticky('a', 0, 40)), acoes), 0)
    expect(no.position).toEqual({ x: 40, y: 0 })
    expect(no.style).toEqual({ width: 100, height: 80 })
    expect(no.dragHandle).toBeUndefined()
  })

  it('bloco que nao mudou volta o mesmo no; mover so troca o do bloco movido', () => {
    const doc = docCom(sticky('a', 0), sticky('b', 1))
    const antes = montarNosDeBlocos(doc, acoes)
    const mapa = new Map(antes.map((n) => [n.id, n]))
    const movido = mesclarOps(doc, [{ op: 'mover', caixas: [{ id: 'b', caixa: { x: 9, y: 9, largura: 100, altura: 80 } }] }])
    const depois = montarNosDeBlocos(movido, acoes, new Map(), mapa)
    expect(ao(depois, 0)).toBe(ao(antes, 0))
    expect(ao(depois, 0).data).toBe(ao(antes, 0).data)
    expect(ao(depois, 1)).not.toBe(ao(antes, 1))
    expect(ao(depois, 1).position).toEqual({ x: 9, y: 9 })
  })

  it('recarga muda o dado do bloco', () => {
    const doc = docCom(sticky('a', 0))
    const antes = ao(montarNosDeBlocos(doc, acoes), 0)
    const depois = ao(montarNosDeBlocos(doc, acoes, new Map([['a', 1]]), new Map([['a', antes]])), 0)
    expect(depois.data.recarga).toBe(1)
  })
})

describe('mesclarOps', () => {
  it('aplica como o main e repetir o que ja valeu nao estraga', () => {
    const doc = docCom(sticky('a', 0))
    const ops = [{ op: 'atualizar', id: 'a', revBase: 0, campos: { texto: 'novo' } }] as const
    const uma = mesclarOps(doc, [...ops])
    expect(uma.blocos[0]).toMatchObject({ texto: 'novo', rev: 1 })
    expect(mesclarOps(uma, [...ops])).toEqual(uma)
    expect(aplicarOps(doc, [...ops]).doc).toEqual(uma)
  })

  it('frame fica atras dos outros blocos (o maior atras do menor) e leva a classe do CSS', () => {
    const f = (id: string, l: number): Bloco => ({
      id, tipo: 'frame', caixa: { x: 0, y: 0, largura: l, altura: l }, z: 9, rev: 0, origem: { de: 'usuario' }, titulo: id, cor: 'cinza',
    })
    const nos = montarNosDeBlocos(docCom(sticky('s', 0), f('pequeno', 100), f('grande', 900)), acoes)
    const z = (id: string): number => nos.find((n) => n.id === id)?.zIndex ?? 0
    expect(z('grande')).toBeLessThan(z('pequeno'))
    expect(z('pequeno') + 1000).toBeLessThan(z('s'))
    expect(nos.find((n) => n.id === 'pequeno')?.className).toBe('bloco-no-frame')
    expect(nos.find((n) => n.id === 's')?.className).toBeUndefined()
  })
})
