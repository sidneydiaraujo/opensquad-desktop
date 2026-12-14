import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Ligacao, Quadro, Repo } from '../../shared/model'
import { arquivoDoKanban, montarPainel, type DepsPainel } from './painel'

const caixa = { x: 0, y: 0, largura: 1, altura: 1 }
const repo = (id: string, caminho: string, extra: Partial<Repo> = {}): Repo => ({
  id,
  nome: id,
  caminho,
  perfilPadraoId: 'principal',
  ...extra,
})
const repos = [
  repo('app', 'C:\\p\\app'),
  repo('copia', 'C:\\p\\app.copias\\claude-2', { copia: { origemId: 'app', branch: 'b', apelido: 'claude-2' } }),
  repo('outro', 'C:\\p\\outro'),
]
const quadro = (id: string, repoId: string, extra: Partial<Quadro> = {}): Quadro => ({
  id,
  repoId,
  perfilId: 'principal',
  tipo: 'agente',
  titulo: id,
  caixa,
  ...extra,
})
const liga = (de: string, para: string): Ligacao => ({ id: `${de}-${para}`, de, para, modo: 'automatico' })

const MD_APP = join('C:\\p\\app', 'KANBAN.md')
const LEITURA = { chave: 'abc123', ativos: [], concluidos: [] }

function deps(quadros: Quadro[], ligacoes: Ligacao[] = [], arquivos: string[] = [MD_APP]): DepsPainel & { lidos: string[] } {
  const lidos: string[] = []
  return {
    quadros,
    ligacoes,
    obterRepo: (id) => {
      const r = repos.find((x) => x.id === id)
      if (!r) throw new Error('Repositório não encontrado')
      return r
    },
    existe: (c) => arquivos.includes(c),
    ler: (a) => (lidos.push(a), LEITURA),
    lidos,
  }
}

describe('arquivoDoKanban', () => {
  it('o KANBAN.md do projeto; a copia usa o da original', () => {
    const d = deps([])
    expect(arquivoDoKanban(quadro('q1', 'app'), d)).toBe(MD_APP)
    expect(arquivoDoKanban(quadro('q2', 'copia'), d)).toBe(MD_APP)
  })
  it('sem arquivo ou com repo que saiu: null', () => {
    expect(arquivoDoKanban(quadro('q1', 'outro'), deps([]))).toBeNull()
    expect(arquivoDoKanban(quadro('q1', 'sumiu'), deps([]))).toBeNull()
  })
})

describe('montarPainel', () => {
  it('quadro sem arquivo: chave nula, listas vazias, nada lido; ligado segue a escolha do quadro', () => {
    const d = deps([quadro('q1', 'outro', { papel: 'Dev', kanban: true })])
    expect(montarPainel('q1', d)).toEqual({
      chave: null,
      ligado: true,
      terminais: [{ quadroId: 'q1', nome: 'Dev' }],
      ativos: [],
      concluidos: [],
    })
    expect(d.lidos).toEqual([])
    expect(montarPainel('q1', deps([quadro('q1', 'outro')])).ligado).toBe(false) // antigo e sem arquivo
  })

  it('com arquivo: le pelo rastreador e devolve o painel do quadro', () => {
    const d = deps([quadro('q1', 'app', { papel: 'Dev' })])
    const p = montarPainel('q1', d)
    expect(d.lidos).toEqual([MD_APP])
    expect(p).toMatchObject({ chave: 'abc123', ligado: true, terminais: [{ quadroId: 'q1', nome: 'Dev' }] })
  })

  it('quadro de antes (sem escolha) com arquivo: ligado; desligado explicito: nao', () => {
    expect(montarPainel('q1', deps([quadro('q1', 'app')])).ligado).toBe(true)
    expect(montarPainel('q1', deps([quadro('q1', 'app', { kanban: false })])).ligado).toBe(false)
  })

  it('quadro que nao existe: erro', () => {
    expect(() => montarPainel('x', deps([]))).toThrow('Quadro não encontrado')
  })

  it('o nome e o do card: papel, senao apelido da copia, senao o titulo', () => {
    const d = deps([quadro('q1', 'app', { titulo: 'app 2' }), quadro('q2', 'copia', { titulo: 'x' })], [liga('q1', 'q2')])
    expect(montarPainel('q1', d).terminais.map((t) => t.nome)).toEqual(['app 2', 'claude-2'])
  })

  it('terminais ligados por linha (em qualquer sentido) que usam o mesmo arquivo entram, depois do proprio', () => {
    const quadros = [
      quadro('q1', 'app', { papel: 'Dev' }),
      quadro('q2', 'copia', { papel: 'Revisor' }), // copia: kanban da original
      quadro('q3', 'app', { papel: 'QA' }),
      quadro('q4', 'app', { papel: 'Solto' }), // sem linha
    ]
    const d = deps(quadros, [liga('q1', 'q2'), liga('q3', 'q1')])
    expect(montarPainel('q1', d).terminais).toEqual([
      { quadroId: 'q1', nome: 'Dev' },
      { quadroId: 'q2', nome: 'Revisor' },
      { quadroId: 'q3', nome: 'QA' },
    ])
    // do lado de q2 so ele e q1 (a linha com q3 e de q1, nao de q2)
    expect(montarPainel('q2', d).terminais.map((t) => t.quadroId)).toEqual(['q2', 'q1'])
  })

  it('colega de outro projeto, com o kanban desligado, ou terminal comum: fora', () => {
    const quadros = [
      quadro('q1', 'app', { papel: 'Dev' }),
      quadro('q2', 'outro', { papel: 'Outro projeto' }),
      quadro('q3', 'app', { papel: 'Mudo', kanban: false }),
      quadro('q4', 'app', { papel: 'Shell', tipo: 'terminal' }),
      quadro('q5', 'sumiu', { papel: 'Sem pasta' }),
    ]
    const d = deps(quadros, [liga('q1', 'q2'), liga('q1', 'q3'), liga('q1', 'q4'), liga('q1', 'q5')], [MD_APP, join('C:\\p\\outro', 'KANBAN.md')])
    expect(montarPainel('q1', d).terminais).toEqual([{ quadroId: 'q1', nome: 'Dev' }])
  })

  it('o colega de um colega nao entra (so as ligacoes diretas)', () => {
    const quadros = [quadro('q1', 'app'), quadro('q2', 'app'), quadro('q3', 'app')]
    expect(montarPainel('q1', deps(quadros, [liga('q1', 'q2'), liga('q2', 'q3')])).terminais.map((t) => t.quadroId)).toEqual(['q1', 'q2'])
  })
})
