// Fatia 55: mudar a selecao inteira de uma vez, contorno, titulo do frame e a barra que nao cobre o titulo.
import { describe, expect, it, vi } from 'vitest'
import { tituloDoFrame, type Bloco, type Conector } from '../../../../shared/blocos'
import { contornoDoBloco, riscos } from '../../../../shared/blocos/contorno'
import { aplicarOps, type Op } from '../../../../shared/blocos/ops'
import { documento, forma, frame, seta } from '../esquema/deTeste'
import { resumoBarra } from './barra'
import { aplicarEmLotes } from './emLotes'
import { setasDaSelecao } from './setasDaSelecao'
import { vaoDoTitulo } from './vaoDoTitulo'

const livre = { tipo: 'livre' as const, x: 0, y: 0 }
const [a, b, c] = [forma('a', 0, 0), forma('b', 300, 0), forma('c', 600, 0)]

describe('setasDaSelecao', () => {
  const meia: Conector = { ...seta('meia', 'a', 'b'), para: livre }
  const solta: Conector = { ...seta('solta', 'a', 'b'), de: livre, para: livre }
  const doc = documento([a, b, c], [seta('ab', 'a', 'b'), seta('bc', 'b', 'c'), meia, solta])
  const ids = (blocos: Bloco[], arestas: Array<{ id: string; selected?: boolean }> = []) => setasDaSelecao(doc, blocos, arestas).map((s) => s.id)
  it('as que ligam so escolhidos, e as marcadas; a que sai para fora nao', () => {
    expect(ids([a, b])).toEqual(['ab', 'meia'])
    expect(ids([a], [{ id: 'bc', selected: true }])).toEqual(['bc', 'meia'])
    expect(ids([])).toEqual([])
  })
  it('com tudo escolhido entram as soltas nas duas pontas', () => expect(ids([a, b, c])).toEqual(['ab', 'bc', 'meia', 'solta']))
})

describe('aplicarEmLotes', () => {
  it('passa do teto do main em partes, e as inversas desfazem na ordem certa', async () => {
    const doc0 = documento([a])
    let doc = doc0
    const aplicar = vi.fn(async (ops: Op[]) => {
      const r = aplicarOps(doc, ops)
      doc = r.doc
      return r
    })
    const ops = [0, 1, 2, 3, 4].map((i): Op => ({ op: 'mover', caixas: [{ id: i === 3 ? 'nao-existe' : 'a', caixa: { ...a!.caixa, x: 10 * (i + 1) } }] }))
    const r = await aplicarEmLotes(ops, aplicar, 2)
    expect(aplicar).toHaveBeenCalledTimes(3)
    expect(r.recusadas.map((x) => x.indice)).toEqual([3])
    expect(aplicarOps(doc, r.inversas).doc).toEqual(doc0)
  })
})

describe('contorno', () => {
  it('sem os campos, cada tipo fica como era', () => {
    expect(contornoDoBloco(a!)).toEqual({ traco: 'cheio', espessura: 'media' })
    expect(contornoDoBloco(frame('f', 0, 0, 100, 100))).toEqual({ traco: 'tracejado', espessura: 'fina' })
    expect(riscos({ traco: 'cheio', espessura: 'grossa' })).toEqual([])
  })
  it('muda forma e frame juntos e desfaz', () => {
    const doc = documento([a!, frame('f', 0, 0, 900, 300)])
    const ops: Op[] = doc.blocos.map((x) => ({ op: 'atualizar', id: x.id, revBase: 0, campos: { bordaTraco: 'cheio', bordaEspessura: 'grossa' } }))
    const r = aplicarOps(doc, ops)
    expect(resumoBarra(r.doc.blocos).contornos).toEqual({ tracos: ['cheio'], espessuras: ['grossa'] })
    expect(aplicarOps(r.doc, r.inversas).doc.blocos.map(contornoDoBloco)).toEqual(doc.blocos.map(contornoDoBloco))
  })
})

describe('titulo do frame', () => {
  it('o nome automatico antigo e o vazio contam como sem titulo', () => {
    expect(['Frame', ' ', '', 'Resolve os contextos'].map((titulo) => tituloDoFrame({ titulo }))).toEqual(['', '', '', 'Resolve os contextos'])
  })
  it('a barra sobe so quando cobriria o titulo', () => {
    const f = frame('f', 0, 100, 400, 300)
    expect(vaoDoTitulo([a!])).toBe(0)
    expect(vaoDoTitulo([f])).toBeGreaterThan(25)
    expect(vaoDoTitulo([f, a!])).toBe(0)
    expect(vaoDoTitulo([frame('g', 0, 0, 9, 9, { alinhar: { h: 'centro', v: 'baixo' } })])).toBe(0)
  })
})
