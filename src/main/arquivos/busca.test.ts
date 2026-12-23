import { describe, expect, it } from 'vitest'
import type { Repo } from '../../shared/model'
import { buscarArquivos } from './busca'
import { IndiceArquivos } from './indice'

const repo = (id: string): Repo => ({ id, nome: id, caminho: `C:/${id}`, perfilPadraoId: 'p' })

/** Arvore falsa: 'pasta/' = pasta. */
function arvore(mapa: Record<string, string[]>) {
  const listadas: string[] = []
  const indice = new IndiceArquivos(async (caminho) => {
    listadas.push(caminho)
    const filhos = mapa[caminho]
    if (!filhos) throw new Error('nao existe')
    return filhos.map((n) => ({ nome: n.replace(/\/$/, ''), pasta: n.endsWith('/') }))
  })
  return { indice, listadas }
}

describe('buscarArquivos', () => {
  const { indice, listadas } = arvore({
    'C:/a': ['docs/', 'node_modules/', 'leia.md', 'package.json'],
    'C:/a/docs': ['ESTADO.md', 'plano/'],
    'C:/a/docs/plano': ['fatia-12.md'],
    'C:/a/node_modules': ['leia.md'],
    'C:/b': ['leia-tambem.md'],
  })

  it('acha pelo nome, em subpastas e em todas as pastas da lista', async () => {
    expect(await buscarArquivos([repo('a'), repo('b')], 'leia', indice)).toEqual([
      { repoId: 'a', relativo: 'leia.md' },
      { repoId: 'b', relativo: 'leia-tambem.md' },
    ])
    expect(await buscarArquivos([repo('a')], 'fatia', indice)).toEqual([{ repoId: 'a', relativo: 'docs/plano/fatia-12.md' }])
  })

  it('nao entra em node_modules e nao devolve pasta', async () => {
    expect(listadas).not.toContain('C:/a/node_modules')
    // "docs" acha os arquivos de dentro pelo caminho, nunca a pasta em si
    expect((await buscarArquivos([repo('a')], 'docs', indice)).map((a) => a.relativo)).toEqual([
      'docs/ESTADO.md',
      'docs/plano/fatia-12.md',
    ])
  })

  it('menos de 2 letras nao busca', async () => {
    expect(await buscarArquivos([repo('a')], 'l', indice)).toEqual([])
  })

  it('para no teto de visitas e no de resultados', async () => {
    const cheia = { 'C:/a': Array.from({ length: 100 }, (_, i) => `x${i}.md`) }
    expect(await buscarArquivos([repo('a')], '.md', arvore(cheia).indice, { visitas: 10, resultados: 50 })).toHaveLength(10)
    expect(await buscarArquivos([repo('a')], '.md', arvore(cheia).indice, { visitas: 1000, resultados: 5 })).toHaveLength(5)
  })

  it('pasta que falha ao listar e pulada', async () => {
    expect(await buscarArquivos([repo('nada')], 'leia', indice)).toEqual([])
  })
})
