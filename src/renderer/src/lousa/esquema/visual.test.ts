import { describe, expect, it } from 'vitest'
import type { Bloco } from '../../../../shared/blocos'
import { letraDoBloco } from '../../../../shared/blocos/letra'
import { aplicarOps } from '../../../../shared/blocos/ops'
import { documento, forma, frame, seta } from './deTeste'
import { abertoDepois, comGrupos, depoisDaSelecao } from './grupos'
import { opsMostrar, paginas, procurar } from './procurar'
import { camposDoVisual, opsVirar, visualDe } from './visual'

const sticky = (id: string, extra = {}): Bloco => ({ id, tipo: 'sticky', texto: 'oi', cor: 'rosa', caixa: { x: 0, y: 0, largura: 180, altura: 130 }, z: 1, rev: 3, origem: { de: 'usuario' }, ...extra }) as Bloco

describe('trocar o tipo', () => {
  it('sticky vira forma com o texto, a cor, a letra, o negrito e a etiqueta', () => {
    const b = sticky('a', { escala: 2, negrito: true, etiquetas: ['duvida'] })
    const { ops } = opsVirar([b], 'forma', 'losango')
    const novo = aplicarOps(documento([b]), ops).doc.blocos[0]!
    expect(novo).toMatchObject({ tipo: 'forma', forma: 'losango', texto: 'oi', cor: 'rosa', borda: 'rosa', negrito: true, etiquetas: ['duvida'] })
    expect(letraDoBloco(novo)).toBe(28)
  })
  it('ida e volta guarda as setas e o Ctrl+Z devolve igual', () => {
    const doc = documento([sticky('a'), forma('b', 400, 0)], [seta('s', 'a', 'b')])
    const r = aplicarOps(doc, opsVirar([doc.blocos[0]!], 'texto').ops)
    expect(r.doc.conectores).toHaveLength(1)
    const volta = aplicarOps(r.doc, r.inversas).doc.blocos[0]!
    expect({ ...volta, rev: 3 }).toEqual(doc.blocos[0])
  })
  it('texto grande demais para o tipo novo nao e cortado: fica como esta e conta', () => {
    const longo: Bloco = { id: 't', tipo: 'texto', tamanho: 'm', texto: 'x'.repeat(9000), caixa: { x: 0, y: 0, largura: 300, altura: 40 }, z: 1, rev: 0, origem: { de: 'usuario' } }
    expect(opsVirar([longo], 'sticky')).toEqual({ ops: [], longos: 1 })
  })
  it('caixa de texto baixinha cresce ao virar sticky; travado e frame ficam', () => {
    const t: Bloco = { id: 't', tipo: 'texto', tamanho: 'm', texto: 'x', caixa: { x: 0, y: 0, largura: 300, altura: 30 }, z: 1, rev: 0, origem: { de: 'usuario' } }
    expect(opsVirar([t], 'sticky').ops[1]).toMatchObject({ op: 'mover', caixas: [{ caixa: { largura: 300, altura: 110 } }] })
    expect(opsVirar([frame('f', 0, 0, 9, 9), forma('b', 0, 0, { travado: true })], 'sticky').ops).toEqual([])
  })
})

it('copiar o visual leva cor, borda, letra e negrito, nunca o texto', () => {
  const v = visualDe(forma('a', 0, 0, { cor: 'verde', escala: 2, negrito: true }))
  expect(camposDoVisual(sticky('b'), v)).toMatchObject({ cor: 'verde', escala: 2, negrito: true })
  expect(v).not.toHaveProperty('texto')
})

describe('grupos', () => {
  const blocos = [forma('a', 0, 0, { grupo: 'g' }), forma('b', 0, 100, { grupo: 'g' }), forma('c', 0, 200), forma('d', 0, 300, { grupo: 'g', travado: true })]
  const sel = (id: string, selected = true) => ({ type: 'select' as const, id, selected })
  const rodar = (m: ReturnType<typeof sel>[], tem: string[], aberto: string | null = null, laco = false) => {
    const escolhidos = new Set(tem)
    return depoisDaSelecao(escolhidos, comGrupos(m, { blocos, escolhidos, noFlow: depoisDaSelecao(escolhidos, m), aberto }, laco))
  }
  it('clicar num membro escolhe o grupo; o travado fica de fora', () => expect([...rodar([sel('a')], [])].sort()).toEqual(['a', 'b']))
  it('Ctrl+clique num membro tira todos', () => expect([...rodar([sel('b', false)], ['a', 'b', 'c'])]).toEqual(['c']))
  it('grupo aberto: cada um sozinho', () => expect([...rodar([sel('a')], [], 'g')]).toEqual(['a']))
  it('no laco, o membro de fora nao tira o grupo', () => {
    const escolhidos = new Set(['a', 'b'])
    const m = [sel('b', false)]
    const r = comGrupos(m, { blocos, escolhidos, noFlow: new Set(['a']), aberto: null }, true)
    expect(r).toEqual([sel('b')])
    expect(comGrupos([sel('a', false)], { blocos, escolhidos, noFlow: new Set(), aberto: null }, true)).toEqual([sel('a', false), sel('b', false)])
  })
  it('sair do grupo aberto fecha', () => {
    expect(abertoDepois([sel('a', false), sel('b')], blocos, 'g')).toBe('g')
    expect(abertoDepois([sel('a', false), sel('c')], blocos, 'g')).toBeNull()
    expect(abertoDepois([sel('a', false)], blocos, 'g')).toBeNull()
  })
})

describe('procurar e apresentar', () => {
  it('acha sem acento, no titulo do frame e na etiqueta, na ordem de leitura', () => {
    const doc = documento([forma('b', 0, 200, { texto: 'Decisão final' }), forma('a', 0, 0, { texto: 'x', etiquetas: ['duvida'] }), frame('f', 0, 400, 9, 9, { titulo: 'DECISÕES' })])
    expect(procurar(doc, 'decis')).toEqual(['b', 'f'])
    expect(procurar(doc, 'duvida')).toEqual(['a'])
    expect(procurar(doc, '  ')).toEqual([])
  })
  it('abre os ramos ate o achado aparecer, mesmo um dentro do outro', () => {
    const doc = documento([forma('a', 0, 0, { recolhido: true }), forma('b', 0, 0, { recolhido: true }), forma('c', 0, 0)], [seta('s', 'a', 'b'), seta('t', 'b', 'c')])
    expect(opsMostrar(doc, 'c').map((o) => (o as { id: string }).id)).toEqual(['a', 'b'])
    expect(opsMostrar(doc, 'a')).toEqual([])
  })
  it('as paginas vao linha por linha, mesmo com os frames um pouco desalinhados', () => {
    const doc = documento([frame('3', 0, 900, 500, 400), frame('2', 600, -30, 500, 400), frame('1', 0, 0, 500, 400)])
    expect(paginas(doc).map((f) => f.id)).toEqual(['1', '2', '3'])
  })
})
