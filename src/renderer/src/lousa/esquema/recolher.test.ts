import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DocumentoBlocos } from '../../../../shared/blocos'
import { aplicarOps } from '../../../../shared/blocos/ops'
import { ocultos } from '../../../../shared/blocos/ramos'
import { documento, forma, seta } from './deTeste'
import { opsRecolher, type ComoRecolher } from './recolher'
import { JANELA_DOIS_MS, criarUmOuDois } from './umOuDois'

const fazer = (doc: DocumentoBlocos, id: string, como: ComoRecolher): DocumentoBlocos => {
  const ops = opsRecolher(doc, id, como)
  if (typeof ops === 'string') throw new Error(ops)
  return aplicarOps(doc, ops).doc
}
const escondidos = (d: DocumentoBlocos): string[] => [...ocultos(d)].sort()
// a volta ao comeco: c -> a
const circulo = documento([forma('a', 0, 0), forma('b', 300, 0), forma('c', 600, 0)], [seta('ab', 'a', 'b'), seta('bc', 'b', 'c'), seta('ca', 'c', 'a')])

describe('opsRecolher', () => {
  it('um clique esconde o que esta a frente, o seguinte solta o proximo, ate abrir', () => {
    const tres = documento([forma('a', 0, 0), forma('b', 300, 0), forma('c', 600, 0)], [seta('ab', 'a', 'b'), seta('bc', 'b', 'c')])
    const um = fazer(tres, 'a', 'passo')
    expect(escondidos(um)).toEqual(['b', 'c'])
    const dois = fazer(um, 'a', 'passo')
    expect(escondidos(dois)).toEqual(['c'])
    expect(fazer(dois, 'a', 'passo').blocos).toEqual(tres.blocos)
  })
  it('dois cliques escondem tudo, tambem no meio da liberacao', () => {
    const meio = fazer(circulo, 'b', 'passo')
    expect(escondidos(meio)).toEqual(['c'])
    expect(escondidos(fazer(meio, 'b', 'tudo'))).toEqual(['a', 'c'])
  })
  it('um Ctrl+Z volta um clique', () => {
    const um = fazer(circulo, 'b', 'tudo')
    const { doc, inversas } = aplicarOps(um, opsRecolher(um, 'b', 'passo') as never)
    expect(escondidos(doc)).toHaveLength(1)
    expect(aplicarOps(doc, inversas).doc.blocos).toEqual(um.blocos)
  })
  it('sem nada depois, ou so com volta para tras, avisa em vez de nao fazer nada', () => {
    expect(opsRecolher(documento([forma('a', 0, 0)]), 'a', 'passo')).toMatch('não tem nenhum outro')
    expect(opsRecolher(circulo, 'c', 'passo')).toMatch('Dois cliques')
    expect(escondidos(fazer(circulo, 'c', 'tudo'))).toEqual(['a', 'b'])
  })
})

describe('um clique ou dois', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())
  it('dois rapidos viram um so pedido; dois devagar, dois pedidos', () => {
    const [um, dois] = [vi.fn(), vi.fn()]
    const u = criarUmOuDois(um, dois)
    u.clicar()
    u.clicar()
    vi.advanceTimersByTime(JANELA_DOIS_MS * 2)
    expect([um.mock.calls.length, dois.mock.calls.length]).toEqual([0, 1])
    u.clicar()
    vi.advanceTimersByTime(JANELA_DOIS_MS + 1)
    u.clicar()
    vi.advanceTimersByTime(JANELA_DOIS_MS + 1)
    expect([um.mock.calls.length, dois.mock.calls.length]).toEqual([2, 1])
  })
})
