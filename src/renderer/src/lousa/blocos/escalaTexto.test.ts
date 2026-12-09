import { describe, expect, it } from 'vitest'
import { documentoVazio, type Bloco, type DocumentoBlocos } from '../../../../shared/blocos'
import { aplicarOps } from '../../../../shared/blocos/ops'
import { consumirCantos, escalaDoBloco, escalaPeloCanto, marcarCanto, opsDeEscala } from './escalaTexto'

const texto = (id: string, largura: number, escala?: number): Bloco => ({
  id,
  tipo: 'texto',
  texto: 'Todas',
  tamanho: 'titulo',
  caixa: { x: 0, y: 0, largura, altura: 60 },
  z: 0,
  rev: 3,
  origem: { de: 'usuario' },
  ...(escala !== undefined ? { escala } : {}),
})
const doc = (...blocos: Bloco[]): DocumentoBlocos => ({ ...documentoVazio(), blocos })

describe('escala da caixa de texto', () => {
  it('sem escala gravada vale 1', () => {
    expect(escalaDoBloco(texto('a', 280))).toBe(1)
    expect(escalaDoBloco(texto('a', 280, 2.5))).toBe(2.5)
  })

  it('cresce na proporcao da largura, a partir da escala que ja tinha', () => {
    expect(escalaPeloCanto(1, 280, 560)).toBe(2)
    expect(escalaPeloCanto(2, 400, 300)).toBe(1.5)
    expect(escalaPeloCanto(1, 300, 400)).toBe(1.333)
  })

  it('fica entre os limites e ignora largura sem sentido', () => {
    expect(escalaPeloCanto(1, 280, 10)).toBe(0.5)
    expect(escalaPeloCanto(10, 100, 1000)).toBe(12)
    expect(escalaPeloCanto(1.5, 0, 300)).toBe(1.5)
  })

  it('so a caixa de texto puxada pelo canto ganha atualizar, com o rev que a tela conhece', () => {
    const d = doc(texto('a', 280), texto('b', 280), { ...texto('c', 200), tipo: 'sticky', cor: 'amarelo' } as Bloco)
    const larguras = new Map([
      ['a', 560],
      ['b', 560],
      ['c', 400],
    ])
    expect(opsDeEscala(new Set(['a', 'c']), larguras, d)).toEqual([{ op: 'atualizar', id: 'a', revBase: 3, campos: { escala: 2 } }])
  })

  it('largura igual nao gera nada', () => {
    expect(opsDeEscala(new Set(['a']), new Map([['a', 280]]), doc(texto('a', 280)))).toEqual([])
  })

  it('o atualizar grava a escala e o desfazer volta para 1, mesmo sem escala antes', () => {
    const d = doc(texto('a', 280))
    const ops = opsDeEscala(new Set(['a']), new Map([['a', 560]]), d)
    const feito = aplicarOps(d, ops)
    expect((feito.doc.blocos[0] as Extract<Bloco, { tipo: 'texto' }>).escala).toBe(2)
    const volta = aplicarOps(feito.doc, feito.inversas)
    expect(escalaDoBloco(volta.doc.blocos[0] as Bloco)).toBe(1)
  })

  it('consumir tira so os marcados, uma vez', () => {
    marcarCanto('x')
    expect([...consumirCantos(['x', 'y'])]).toEqual(['x'])
    expect(consumirCantos(['x']).size).toBe(0)
  })
})
