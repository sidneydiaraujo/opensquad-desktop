import { describe, expect, it, vi } from 'vitest'
import { MemoriaDeLinks, VALIDADE_ACHADO_MS, VALIDADE_NAO_ACHADO_MS } from './resolverLink'

const P = { repoIds: ['r1'], pastas: [] }

function montar() {
  const relogio = { agora: 0 }
  const main = vi.fn(async (_r: string[], textos: string[]) =>
    textos.map((t) => (t.endsWith('.md') ? { repoId: 'r1', relativo: `docs/${t}` } : null)),
  )
  return { relogio, main, memoria: new MemoriaDeLinks(main, () => relogio.agora) }
}

describe('MemoriaDeLinks', () => {
  it('pergunta num lote so e depois sabe na hora', async () => {
    const { memoria, main } = montar()
    expect(memoria.sabe(P, 'a.md')).toBeUndefined()
    await memoria.pedir(P, ['a.md', 'b.ts', 'a.md'])
    expect(main).toHaveBeenCalledTimes(1)
    expect(main.mock.calls[0]?.[1]).toEqual(['a.md', 'b.ts'])
    expect(memoria.sabe(P, 'a.md')).toEqual({ repoId: 'r1', relativo: 'docs/a.md' })
    expect(memoria.sabe(P, 'b.ts')).toBeNull()
  })

  it('vencida, pergunta de novo mas continua sabendo; quem nao existia vence antes', async () => {
    const { memoria, main, relogio } = montar()
    await memoria.pedir(P, ['a.md', 'b.ts'])
    relogio.agora = VALIDADE_NAO_ACHADO_MS + 1
    await memoria.pedir(P, ['a.md', 'b.ts'])
    expect(main.mock.calls[1]?.[1]).toEqual(['b.ts'])
    relogio.agora = VALIDADE_ACHADO_MS + 1
    const pedido = memoria.pedir(P, ['a.md'])
    expect(memoria.sabe(P, 'a.md')).toEqual({ repoId: 'r1', relativo: 'docs/a.md' })
    await pedido
    expect(main).toHaveBeenCalledTimes(3)
  })

  it('quem pergunta de novo no meio espera a mesma resposta; erro do main vira "nao e link"', async () => {
    const { memoria, main } = montar()
    await Promise.all([memoria.pedir(P, ['a.md']), memoria.pedir(P, ['a.md'])])
    expect(main).toHaveBeenCalledTimes(1)
    const quebrada = new MemoriaDeLinks(async () => Promise.reject(new Error('x')))
    await quebrada.pedir(P, ['a.md'])
    expect(quebrada.sabe(P, 'a.md')).toBeNull()
  })

  it('a pasta citada acima muda a resposta do nome solto, nao a do caminho inteiro', async () => {
    const { memoria } = montar()
    await memoria.pedir(P, ['a.md', 'C:\\x\\a.md'])
    const comPasta = { ...P, pastas: ['docs/plano'] }
    expect(memoria.sabe(comPasta, 'a.md')).toBeUndefined()
    expect(memoria.sabe(comPasta, 'C:\\x\\a.md')).toBeDefined()
  })
})
