import { describe, expect, it } from 'vitest'
import type { AvisoAgente, Ligacao, Quadro, Repo } from '../../../shared/model'
import { aplicarAviso, marcarVisto, type MapaAtencao } from '../lousa/atencao'
import { pastaDoChip, resumoDaIlha } from './ilhaResumo'

const quadro = (id: string, extra: Partial<Quadro> = {}): Quadro => ({
  id,
  repoId: 'app',
  perfilId: 'p',
  tipo: 'agente',
  titulo: `Claude ${id}`,
  caixa: { x: 0, y: 0, largura: 640, altura: 420 },
  ...extra,
})
const repos: Repo[] = [
  { id: 'app', nome: 'app', caminho: 'C:\\app', perfilPadraoId: 'p' },
  { id: 'site', nome: 'site', caminho: 'C:\\site', perfilPadraoId: 'p' },
  {
    id: 'c1',
    nome: 'app ⑂ c1',
    caminho: 'C:\\app.copias\\c1',
    perfilPadraoId: 'p',
    copia: { origemId: 'app', branch: 'lousa/c1', apelido: 'c1' },
  },
  { id: 'livre', nome: 'livre', caminho: 'C:\\livre', perfilPadraoId: 'p' },
]
const avisos = (lista: Array<[string, AvisoAgente, number]>): MapaAtencao =>
  lista.reduce<MapaAtencao>((m, [id, aviso, quando]) => aplicarAviso(m, id, aviso, quando), new Map())
const sem: Ligacao[] = []

describe('resumoDaIlha (F7)', () => {
  it('conta cada estado e lista as colunas na ordem da lousa, com a frase do agente', () => {
    const quadros = [
      quadro('a', { papel: 'Designer B' }),
      quadro('b', { perfilId: 'e' }),
      quadro('c', { papel: 'Arquiteto' }),
      quadro('d'),
    ]
    const mapa = avisos([
      ['a', { estado: 'esperando', motivo: 'pergunta', mensagem: 'Posso sobrescrever o arquivo?' }, 10],
      ['b', { estado: 'trabalhando', mensagem: 'criando 3 colegas' }, 20],
      ['c', { estado: 'terminou', mensagem: 'relatório em viabilidade.md' }, 30],
      ['d', { estado: 'parado' }, 40],
    ])
    const r = resumoDaIlha(mapa, { quadros, repos, ligacoes: sem })
    expect(r.contagens).toEqual({ trabalhando: 1, esperando: 1, prontos: 1 })
    expect(r.colunas.esperando).toEqual([
      { quadroId: 'a', nome: 'Designer B', perfilId: 'p', frase: 'Posso sobrescrever o arquivo?' },
    ])
    expect(r.colunas.trabalhando).toEqual([{ quadroId: 'b', nome: 'Claude b', perfilId: 'e', frase: 'criando 3 colegas' }])
    expect(r.colunas.prontos).toEqual([
      { quadroId: 'c', nome: 'Arquiteto', perfilId: 'p', frase: 'relatório em viabilidade.md' },
    ])
  })

  it('esperando sem frase mostra o motivo; erro tambem pede o Sidney', () => {
    const mapa = avisos([
      ['a', { estado: 'esperando', motivo: 'permissao' }, 1],
      ['b', { estado: 'erro' }, 2],
    ])
    const r = resumoDaIlha(mapa, { quadros: [quadro('a'), quadro('b')], repos, ligacoes: sem })
    expect(r.colunas.esperando.map((i) => i.frase)).toEqual(['pedindo permissão', 'erro'])
    expect(r.contagens.esperando).toBe(2)
  })

  it('quem foi visto sai do esperando e dos prontos', () => {
    let mapa = avisos([
      ['a', { estado: 'esperando' }, 1],
      ['b', { estado: 'terminou' }, 2],
    ])
    mapa = marcarVisto(marcarVisto(mapa, 'a'), 'b')
    const r = resumoDaIlha(mapa, { quadros: [quadro('a'), quadro('b')], repos, ligacoes: sem })
    expect(r.contagens).toEqual({ trabalhando: 0, esperando: 0, prontos: 0 })
    expect(r.destaque).toBeNull()
  })

  it('pronto sem frase mostra o projeto; quem dorme entra depois, sem mudar o contador', () => {
    const mapa = avisos([['a', { estado: 'terminou' }, 5]])
    const quadros = [quadro('z', { dormindo: true, papel: 'Revisor' }), quadro('a', { repoId: 'c1' })]
    const r = resumoDaIlha(mapa, { quadros, repos, ligacoes: sem })
    expect(r.colunas.prontos.map((i) => [i.nome, i.frase, i.dormindo])).toEqual([
      ['Claude a', 'app', undefined],
      ['Revisor', 'dormindo', true],
    ])
    expect(r.contagens.prontos).toBe(1)
  })

  it('a fila de prontos segue a regra do time: o membro que terminou nao entra', () => {
    const mapa = avisos([
      ['lider', { estado: 'trabalhando' }, 1],
      ['membro', { estado: 'terminou' }, 2],
    ])
    const ligacoes: Ligacao[] = [{ id: 'l', de: 'lider', para: 'membro', modo: 'automatico' }]
    const r = resumoDaIlha(mapa, { quadros: [quadro('lider'), quadro('membro')], repos, ligacoes })
    expect(r.contagens.prontos).toBe(0)
  })

  it('destaca esperando > trabalhando > pronto', () => {
    const dados = { quadros: [quadro('a'), quadro('b'), quadro('c')], repos, ligacoes: sem }
    const todos = avisos([
      ['a', { estado: 'terminou' }, 1],
      ['b', { estado: 'trabalhando' }, 2],
      ['c', { estado: 'esperando' }, 3],
    ])
    expect(resumoDaIlha(todos, dados).destaque).toBe('esperando')
    expect(resumoDaIlha(marcarVisto(todos, 'c'), dados).destaque).toBe('trabalhando')
    expect(resumoDaIlha(avisos([['a', { estado: 'terminou' }, 1]]), dados).destaque).toBe('pronto')
  })
})

describe('pastaDoChip (F7)', () => {
  const quadros = [quadro('a', { repoId: 'site' }), quadro('b'), quadro('c', { repoId: 'c1' })]

  it('a pasta do quadro em foco; numa copia, o nome da original', () => {
    expect(pastaDoChip(quadros, repos, 'a')).toBe('site')
    expect(pastaDoChip(quadros, repos, 'c')).toBe('app')
  })

  it('sem foco (ou foco num quadro que sumiu): a pasta com mais quadros, a copia contando como a original', () => {
    expect(pastaDoChip(quadros, repos, null)).toBe('app')
    expect(pastaDoChip(quadros, repos, 'sumiu')).toBe('app')
  })

  it('empate: a que aparece primeiro na lousa', () => {
    expect(pastaDoChip([quadro('a', { repoId: 'site' }), quadro('b')], repos, null)).toBe('site')
  })

  it('pasta livre com projeto achado (D65): vale o projeto', () => {
    expect(pastaDoChip([quadro('a', { repoId: 'livre', projeto: 'site' })], repos, 'a')).toBe('site')
  })

  it('sem quadros, nada', () => {
    expect(pastaDoChip([], repos, null)).toBeNull()
  })
})
