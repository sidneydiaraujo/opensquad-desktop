import { describe, expect, it } from 'vitest'
import { documentoVazio, type Bloco, type Conector, type DocumentoBlocos, type Ponta } from '../../../../shared/blocos'
import { conectorPadrao, jaLigados, religado } from '../../../../shared/blocos/conector'
import { aplicarOps } from '../../../../shared/blocos/ops'
import { copiarBlocos } from './colar'
import { ancorasDe, ehAncora, noDaPonta, opsDasPontasNoFrame } from './setaLivre'

const caixa = (x: number, y: number, largura = 100, altura = 100) => ({ x, y, largura, altura })
const sticky = (id: string, x = 0, y = 0): Bloco => ({ id, tipo: 'sticky', texto: id, cor: 'amarelo', z: 0, rev: 0, origem: { de: 'usuario' }, caixa: caixa(x, y) })
const frame = (id: string, x: number, y: number): Bloco => ({ id, tipo: 'frame', titulo: id, cor: 'cinza', z: -1, rev: 0, origem: { de: 'usuario' }, caixa: caixa(x, y, 500, 500) })
const b = (id: string): Ponta => ({ tipo: 'bloco', id })
const livre = (x: number, y: number): Ponta => ({ tipo: 'livre', x, y })
const doc = (blocos: Bloco[], conectores: Conector[]): DocumentoBlocos => ({ ...documentoVazio(), blocos, conectores })

describe('religar', () => {
  const agente = { de: 'agente' as const, quadroId: 'q', lote: 'l' }
  const c: Conector = { ...conectorPadrao('c', b('a'), b('b')), cor: 'verde', rotulo: 'sim', origem: agente }

  it('troca a ponta, guarda a aparencia, passa a ser do usuario, e o desfazer devolve tudo', () => {
    const d = doc([sticky('a'), sticky('b'), sticky('x')], [c])
    const r = aplicarOps(d, [{ op: 'religar', id: 'c', para: { tipo: 'bloco', id: 'x', lado: 'cima', em: 0.2 } }])
    expect(r.doc.conectores[0]).toMatchObject({ para: { id: 'x', lado: 'cima', em: 0.2 }, cor: 'verde', rotulo: 'sim', origem: { de: 'usuario' } })
    expect(aplicarOps(r.doc, r.inversas).doc).toEqual(d)
  })

  it('so mudar o lugar no mesmo bloco nao troca o dono', () => {
    expect(religado(c, { para: { tipo: 'bloco', id: 'b', lado: 'baixo' } }).origem).toEqual(agente)
  })

  it('recusa bloco que nao existe, o mesmo bloco e terminal com terminal; aceita solta', () => {
    const d = doc([sticky('a'), sticky('b')], [conectorPadrao('c', b('a'), b('b')), conectorPadrao('t', { tipo: 'quadro', id: 'q1' }, b('a'))])
    const tentar = (id: string, para: Ponta) => aplicarOps(d, [{ op: 'religar', id, para }], { quadros: new Set(['q1', 'q2']) }).recusadas.length
    expect(tentar('c', b('zz'))).toBe(1)
    expect(tentar('c', b('a'))).toBe(1)
    expect(tentar('t', { tipo: 'quadro', id: 'q2' })).toBe(1)
    expect(tentar('c', livre(5, 5))).toBe(0)
  })

  it('duas setas soltas nunca sao "ja ligadas"', () => {
    expect(jaLigados([conectorPadrao('c', livre(0, 0), livre(1, 1))], livre(0, 0), livre(1, 1))).toBe(false)
    expect(jaLigados([conectorPadrao('c', b('a'), b('b'))], b('a'), b('b'), 'c')).toBe(false)
  })
})

describe('dobra e espessura no documento', () => {
  it('guarda, desfaz e endireita', () => {
    const d = doc([sticky('a'), sticky('b')], [conectorPadrao('c', b('a'), b('b'))])
    const r = aplicarOps(d, [{ op: 'ajustarConector', id: 'c', campos: { dobra: { ao: 0.5, fora: 30 }, espessura: 'grossa' } }])
    expect(r.doc.conectores[0]).toMatchObject({ dobra: { ao: 0.5, fora: 30 }, espessura: 'grossa' })
    const volta = aplicarOps(r.doc, r.inversas).doc.conectores[0]
    expect(volta?.dobra).toBeUndefined()
    // a mesma dobra de novo nao gasta um Ctrl+Z
    expect(aplicarOps(r.doc, [{ op: 'ajustarConector', id: 'c', campos: { dobra: { ao: 0.5, fora: 30 } } }]).inversas).toEqual([])
  })
})

describe('pontas soltas', () => {
  const c = conectorPadrao('c', b('a'), livre(50, 60))
  it('viram nos invisiveis so onde ha ponta solta', () => {
    const nos = ancorasDe(doc([sticky('a')], [c]))
    expect(nos.map((n) => n.id)).toEqual([noDaPonta(c, 'para')])
    expect(ehAncora(nos[0]!.id)).toBe(true)
    expect(noDaPonta(c, 'de')).toBe('a')
  })

  it('o frame que anda leva a ponta que esta dentro; o que muda de tamanho nao', () => {
    const d = doc([frame('f', 0, 0), sticky('a', 900, 0)], [c])
    expect(opsDasPontasNoFrame(d, [{ id: 'f', caixa: caixa(10, 20, 500, 500) }])).toEqual([{ op: 'religar', id: 'c', para: livre(60, 80) }])
    expect(opsDasPontasNoFrame(d, [{ id: 'f', caixa: caixa(0, 0, 700, 500) }])).toEqual([])
    expect(opsDasPontasNoFrame(d, [{ id: 'a', caixa: caixa(0, 0) }])).toEqual([])
  })

  it('copiar: vai com o bloco dela; solta nas duas pontas, so se foi escolhida', () => {
    const soltas = conectorPadrao('s', livre(0, 0), livre(9, 9))
    const copia = (escolhidas: string[]) => copiarBlocos([sticky('a')], [c, soltas], { vez: 1, zAcima: 1, soltas: new Set(escolhidas) }).conectores
    expect(copia([])).toHaveLength(1)
    expect(copia([])[0]?.para).toEqual(livre(74, 84))
    expect(copia(['s'])).toHaveLength(2)
  })
})
