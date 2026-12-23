import { describe, expect, it } from 'vitest'
import type { Repo } from '../../shared/model'
import { ProcuradorDeCitados } from './citados'

const repo = (id: string, caminho: string): Repo => ({ id, nome: id, caminho, perfilPadraoId: 'p' })
const APP = repo('app', 'C:\\proj\\app')
const API = repo('api', 'C:\\proj\\api')
const CASA = repo('casa', 'C:\\proj')

function montar(repos: Repo[], arquivos: Record<string, Record<string, number>>) {
  const existe = (id: string, rel: string) => Object.keys(arquivos[id] ?? {}).some((a) => a.toLowerCase() === rel.toLowerCase())
  const p = new ProcuradorDeCitados({
    repos: () => repos,
    home: 'C:\\Users\\eu',
    existe: async (id, rel) => existe(id, rel),
    mudouEm: async (r, rel) => arquivos[r.id]?.[rel] ?? 0,
    indice: {
      terminamCom: async (raiz, fim) => {
        const r = repos.find((x) => x.caminho === raiz)!
        return Object.keys(arquivos[r.id] ?? {}).filter((a) => `/${a}`.toLowerCase().endsWith(`/${fim.toLowerCase()}`))
      },
    },
  })
  return async (texto: string, pastas: string[] = [], de = ['app']) => {
    const [a] = await p.achar(de, [texto], pastas)
    return a ? `${a.repoId}:${a.relativo}` : null
  }
}

describe('ProcuradorDeCitados', () => {
  const achar = montar([APP, API], {
    app: { 'docs/ESTADO.md': 1, 'leia.md': 1, 'docs/leia.md': 5, 'src/relatório final.md': 1 },
    api: { 'docs/rotas.md': 1 },
  })

  it('caminho da pasta do quadro, com linha, com barra do Windows e com "./"', async () => {
    expect(await achar('docs\\ESTADO.md:12')).toBe('app:docs/ESTADO.md')
    expect(await achar('./leia.md:3:7')).toBe('app:leia.md')
  })

  it('caminho inteiro em OUTRA pasta salva tambem abre, e o do Git Bash', async () => {
    expect(await achar('C:\\proj\\api\\docs\\rotas.md')).toBe('api:docs/rotas.md')
    expect(await achar('/c/proj/api/docs/rotas.md')).toBe('api:docs/rotas.md')
    expect(await achar('../api/docs/rotas.md')).toBe('api:docs/rotas.md')
  })

  it('fora de todas as pastas salvas nunca vira link', async () => {
    expect(await achar('C:\\Windows\\win.ini')).toBeNull()
    expect(await achar('C:\\proj\\app-outro\\a.md')).toBeNull()
    expect(await achar('../../fora.md')).toBeNull()
    expect(await achar('~/.claude/CLAUDE.md')).toBeNull()
  })

  it('nome solto: a pasta citada logo acima manda; sem ela, o que mudou por ultimo', async () => {
    expect(await achar('ESTADO.md')).toBe('app:docs/ESTADO.md')
    expect(await achar('rotas.md', ['C:\\proj\\api\\docs'])).toBe('api:docs/rotas.md')
    expect(await achar('leia.md', ['docs'])).toBe('app:docs/leia.md')
    expect(await achar('leia.md')).toBe('app:leia.md')
    expect(await achar('relatório final.md')).toBe('app:src/relatório final.md')
    expect(await achar('sumiu.md', ['docs'])).toBeNull()
  })

  it('nome repetido sem um na raiz: o mais novo', async () => {
    const outro = montar([APP], { app: { 'a/README.md': 1, 'b/README.md': 9 } })
    expect(await outro('README.md')).toBe('app:b/README.md')
  })

  it('pasta salva dentro de outra: vale a mais funda; o projeto do quadro tambem e olhado', async () => {
    const dentro = montar([CASA, APP], { casa: { 'app/x.md': 1 }, app: { 'x.md': 1, 'docs/y.md': 1 } })
    expect(await dentro('C:/proj/app/x.md', [], ['casa'])).toBe('app:x.md')
    expect(await dentro('docs/y.md', [], ['casa', 'app'])).toBe('app:docs/y.md')
  })
})
