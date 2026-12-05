import { describe, expect, it } from 'vitest'
import { documentoVazio, type DocumentoBlocos } from '../blocos'
import type { Nota } from '../model'
import { migrarNotas, notasParaBlocos } from './migrar'

const nota = (id: string, largura = 300, altura = 200): Nota => ({ id, texto: `# ${id}\ncorpo`, caixa: { x: 10, y: -20, largura, altura } })

describe('notasParaBlocos', () => {
  it('mesma caixa, texto e id; texto m, rev 0, do usuario, z em sequencia', () => {
    expect(notasParaBlocos([nota('n1'), nota('n2')], 5)).toEqual([
      { id: 'n1', tipo: 'texto', texto: '# n1\ncorpo', tamanho: 'm', caixa: { x: 10, y: -20, largura: 300, altura: 200 }, z: 5, rev: 0, origem: { de: 'usuario' } },
      { id: 'n2', tipo: 'texto', texto: '# n2\ncorpo', tamanho: 'm', caixa: { x: 10, y: -20, largura: 300, altura: 200 }, z: 6, rev: 0, origem: { de: 'usuario' } },
    ])
  })
  it('caixa menor que o minimo do texto (120x40) cresce ate o minimo', () => {
    expect(notasParaBlocos([nota('n', 50, 10)], 0)[0]?.caixa).toEqual({ x: 10, y: -20, largura: 120, altura: 40 })
  })
})

describe('migrarNotas', () => {
  it('junta as notas acima dos blocos que ja existem e marca notasMigradas', () => {
    const doc: DocumentoBlocos = {
      ...documentoVazio(),
      blocos: [{ id: 'b_a', tipo: 'sticky', texto: '', cor: 'amarelo', caixa: { x: 0, y: 0, largura: 80, altura: 80 }, z: 3, rev: 0, origem: { de: 'usuario' } }],
    }
    const r = migrarNotas(doc, [nota('n1')])
    expect(r.mudou).toBe(true)
    expect(r.doc.notasMigradas).toBe(true)
    expect(r.doc.blocos.map((b) => [b.id, b.z])).toEqual([['b_a', 3], ['n1', 4]])
  })
  it('segunda chamada nao duplica', () => {
    const uma = migrarNotas(documentoVazio(), [nota('n1')])
    const duas = migrarNotas(uma.doc, [nota('n1')])
    expect(duas.mudou).toBe(false)
    expect(duas.doc.blocos).toHaveLength(1)
  })
  it('id que ja existe no documento nao duplica, mesmo sem a marca', () => {
    const doc = { ...migrarNotas(documentoVazio(), [nota('n1')]).doc, notasMigradas: undefined }
    expect(migrarNotas(doc, [nota('n1')]).doc.blocos).toHaveLength(1)
  })
  it('zero notas: marca notasMigradas mesmo assim (a nota nunca volta a migrar)', () => {
    expect(migrarNotas(documentoVazio(), [])).toEqual({ doc: { ...documentoVazio(), notasMigradas: true }, mudou: true })
  })
})
