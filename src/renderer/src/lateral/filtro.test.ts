import { describe, expect, it } from 'vitest'
import type { Linha } from '../explorador/arvore'
import { casa, filtrarItens, filtrarLinhas, normalizar } from './filtro'
import { juntarQuadros } from './sessao'

const linha = (relativo: string, pasta = false, repoId = 'r1'): Linha => ({
  repoId,
  relativo,
  nome: relativo === '' ? repoId : (relativo.split('/').pop() ?? ''),
  pasta,
  nivel: relativo === '' ? 0 : relativo.split('/').length,
  aberta: pasta,
})

const arvore: Linha[] = [
  linha('', true),
  linha('docs', true),
  linha('docs/discovery', true),
  linha('docs/discovery/BRIEF.md'),
  linha('docs/discovery/viabilidade.md'),
  linha('src', true),
  linha('src/App.tsx'),
  linha('CLAUDE.md'),
  { ...linha('plano', true), estado: 'carregando', nivel: 1 },
  linha('', true, 'r2'),
  linha('leia-me.txt', false, 'r2'),
]

describe('busca nas gavetas (F8a)', () => {
  it('ignora maiuscula e acento', () => {
    expect(normalizar('  Histórico ')).toBe('historico')
    expect(casa('Histórico de sessões', 'SESSOES')).toBe(true)
    expect(casa('Arquivos', 'zzz')).toBe(false)
    expect(casa('qualquer coisa', '   ')).toBe(true)
  })

  it('sem termo, a arvore vem inteira (inclusive o aviso de leitura)', () => {
    expect(filtrarLinhas(arvore, '')).toBe(arvore)
    expect(filtrarLinhas(arvore, '  ')).toBe(arvore)
  })

  it('o arquivo que casa traz o caminho ate ele e some o resto', () => {
    const r = filtrarLinhas(arvore, 'brief')
    expect(r.map((l) => `${l.repoId}:${l.relativo}`)).toEqual(['r1:', 'r1:docs', 'r1:docs/discovery', 'r1:docs/discovery/BRIEF.md'])
  })

  it('casa por pedaco do nome e por pasta; so enxerga o que ja foi lido', () => {
    expect(filtrarLinhas(arvore, '.md').map((l) => l.relativo)).toEqual([
      '',
      'docs',
      'docs/discovery',
      'docs/discovery/BRIEF.md',
      'docs/discovery/viabilidade.md',
      'CLAUDE.md',
    ])
    expect(filtrarLinhas(arvore, 'disco').map((l) => l.relativo)).toEqual(['', 'docs', 'docs/discovery'])
    expect(filtrarLinhas(arvore, 'nao-existe')).toEqual([])
  })

  it('cada repositorio mantem so o que e dele', () => {
    const r = filtrarLinhas(arvore, 'leia')
    expect(r.map((l) => `${l.repoId}:${l.relativo}`)).toEqual(['r2:', 'r2:leia-me.txt'])
  })

  it('o nome da raiz sozinho nao puxa o repositorio inteiro', () => {
    expect(filtrarLinhas(arvore, 'r1')).toEqual([])
  })

  it('o historico filtra por nome, pasta ou conta', () => {
    const h = juntarQuadros(
      [],
      [
        { quadroId: 'a', nome: 'Monte o time', pasta: 'lousa-ia', conta: 'Pessoal', cor: '#111', tipo: 'agente' },
        { quadroId: 'b', nome: 'Revisor', pasta: 'site', conta: 'Empresa', cor: '#222', tipo: 'terminal' },
      ],
      0,
    )
    expect(filtrarItens(h, 'time').map((i) => i.quadroId)).toEqual(['a'])
    expect(filtrarItens(h, 'SITE').map((i) => i.quadroId)).toEqual(['b'])
    expect(filtrarItens(h, 'empresa').map((i) => i.quadroId)).toEqual(['b'])
    expect(filtrarItens(h, '')).toHaveLength(2)
  })
})
