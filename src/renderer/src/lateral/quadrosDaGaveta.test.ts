import { describe, expect, it } from 'vitest'
import type { Quadro, Repo } from '../../../shared/model'
import { aplicarAviso, type MapaAtencao } from '../lousa/atencao'
import { listasDaGaveta, listasVazias, ramoCurto, tomDoQuadro, type EntradaDaGaveta, type PerfilDaGaveta } from './quadrosDaGaveta'

const perfis: PerfilDaGaveta[] = [
  { id: 'principal', nome: 'Principal', provedor: 'claude' },
  { id: 'empresa', nome: 'Empresa', provedor: 'claude' },
  { id: 'cx:padrao', nome: 'Codex', provedor: 'codex' },
]

const quadro = (id: string, extra: Partial<Quadro> = {}): Quadro => ({
  id,
  repoId: 'r1',
  perfilId: 'principal',
  tipo: 'agente',
  titulo: id,
  caixa: { x: 0, y: 0, largura: 100, altura: 100 },
  ...extra,
})

const repo = (id: string, nome: string, extra: Partial<Repo> = {}): Repo => ({
  id,
  nome,
  caminho: `D:\\${nome}`,
  perfilPadraoId: 'principal',
  ...extra,
})

const vazio: MapaAtencao = new Map()

const entrada = (extra: Partial<EntradaDaGaveta> = {}): EntradaDaGaveta => ({
  quadros: [],
  repos: [],
  perfis,
  mapa: vazio,
  termo: '',
  ...extra,
})

describe('tomDoQuadro', () => {
  it('segue o aviso do agente; sem aviso ou parado, neutro', () => {
    let mapa: MapaAtencao = vazio
    mapa = aplicarAviso(mapa, 'a', { estado: 'trabalhando' })
    mapa = aplicarAviso(mapa, 'b', { estado: 'esperando', motivo: 'pergunta' })
    mapa = aplicarAviso(mapa, 'c', { estado: 'terminou' })
    mapa = aplicarAviso(mapa, 'd', { estado: 'erro' })
    mapa = aplicarAviso(mapa, 'e', { estado: 'parado' })
    const tom = (id: string): string => tomDoQuadro({ id }, mapa)
    expect([tom('a'), tom('b'), tom('c'), tom('d'), tom('e'), tom('f')]).toEqual(['trab', 'esp', 'ok', 'erro', 'nenhum', 'nenhum'])
  })

  it('quadro dormindo e neutro mesmo com o ultimo aviso guardado', () => {
    const mapa = aplicarAviso(vazio, 'a', { estado: 'esperando' })
    expect(tomDoQuadro({ id: 'a', dormindo: true }, mapa)).toBe('nenhum')
  })
})

describe('por conta', () => {
  const quadros = [
    quadro('q1', { titulo: 'Claude 51' }),
    quadro('q2', { perfilId: 'cx:padrao', titulo: 'Revisor 1', papel: 'Revisor' }),
    quadro('q3', { perfilId: 'empresa', titulo: 'Claude 2' }),
    quadro('q4', { titulo: 'Designer', dormindo: true }),
  ]

  it('agrupa pela ordem das contas e depois pela ordem da lousa; a sigla e a letra e o provedor', () => {
    const l = listasDaGaveta(entrada({ quadros }))
    expect(l.porConta.map((i) => [i.nome, i.sigla])).toEqual([
      ['Claude 51', 'P · Claude'],
      ['Designer', 'P · Claude'],
      ['Claude 2', 'E · Claude'],
      ['Revisor', 'C · Codex'],
    ])
    expect(l.porConta.find((i) => i.nome === 'Designer')?.dormindo).toBe(true)
  })

  it('o estado vem do mapa de atencao', () => {
    const mapa = aplicarAviso(vazio, 'q3', { estado: 'terminou' })
    expect(listasDaGaveta(entrada({ quadros, mapa })).porConta.find((i) => i.quadroId === 'q3')?.tom).toBe('ok')
  })

  it('a conta que sumiu vai para o fim, com a sigla "conta removida"', () => {
    const l = listasDaGaveta(entrada({ quadros: [quadro('x', { perfilId: 'sumiu' }), quadro('y')] }))
    expect(l.porConta.map((i) => i.quadroId)).toEqual(['y', 'x'])
    expect(l.porConta[1]?.sigla).toBe('conta removida')
  })

  it('a busca casa pelo nome, pela conta e pelo provedor, sem maiuscula nem acento', () => {
    const nomes = (termo: string): string[] => listasDaGaveta(entrada({ quadros, termo })).porConta.map((i) => i.nome)
    expect(nomes('REVISOR')).toEqual(['Revisor'])
    expect(nomes('empresa')).toEqual(['Claude 2'])
    expect(nomes('codex')).toEqual(['Revisor'])
    expect(nomes('zzz')).toEqual([])
  })
})

describe('por repositorio e recentes', () => {
  const repos = [
    repo('r1', 'lousa-ia'),
    repo('r2', 'lousa-ia-claude-53', { copia: { origemId: 'r1', branch: 'lousa/designer-b', apelido: 'claude-53' } }),
    repo('r3', 'claude-pessoal'),
    repo('r4', 'site'),
  ]
  const quadros = [quadro('q1'), quadro('q2'), quadro('q3', { repoId: 'r2' })]

  it('pasta com quadro vai para "Por repositorio"; a copia mostra "pasta · ramo" e "1 ramo"', () => {
    const l = listasDaGaveta(entrada({ repos, quadros }))
    expect(l.porRepositorio).toEqual([
      { repoId: 'r1', nome: 'lousa-ia', ramo: false, detalhe: '2 quadros', primeiroQuadroId: 'q1' },
      { repoId: 'r2', nome: 'lousa-ia · designer-b', ramo: true, detalhe: '1 ramo', primeiroQuadroId: 'q3' },
    ])
  })

  it('"1 quadro" no singular', () => {
    const l = listasDaGaveta(entrada({ repos: [repos[0] as Repo], quadros: [quadro('q1')] }))
    expect(l.porRepositorio[0]?.detalhe).toBe('1 quadro')
  })

  it('pasta sem quadro vai para as recentes, a mais nova primeiro, sem primeiro quadro (o clique abre um novo)', () => {
    const l = listasDaGaveta(entrada({ repos, quadros }))
    expect(l.recentes.map((i) => [i.nome, i.primeiroQuadroId])).toEqual([
      ['site', null],
      ['claude-pessoal', null],
    ])
  })

  it('a copia sem quadro tambem e recente, com o icone de ramo', () => {
    const l = listasDaGaveta(entrada({ repos, quadros: [quadro('q1')] }))
    expect(l.recentes.map((i) => [i.nome, i.ramo])).toEqual([
      ['site', false],
      ['claude-pessoal', false],
      ['lousa-ia · designer-b', true],
    ])
  })

  it('a copia do repositorio compartilhado nao e "recente": tem secao propria', () => {
    const l = listasDaGaveta(entrada({ repos: [repo('c1', 'rede', { compartilhadoDe: 'principal' })] }))
    expect(l.recentes).toEqual([])
  })

  it('a busca filtra as duas listas pelo nome da pasta ou do ramo', () => {
    expect(listasDaGaveta(entrada({ repos, quadros, termo: 'designer' })).porRepositorio.map((i) => i.repoId)).toEqual(['r2'])
    const l = listasDaGaveta(entrada({ repos, quadros, termo: 'SITE' }))
    expect(l.porRepositorio).toEqual([])
    expect(l.recentes.map((i) => i.repoId)).toEqual(['r4'])
  })
})

describe('repositorio compartilhado', () => {
  const comRede: PerfilDaGaveta[] = [
    ...perfis.slice(0, 1),
    { id: 'empresa', nome: 'Empresa', provedor: 'claude', compartilhado: { url: 'https://exemplo.test/time/app.git', pasta: 'D:\\repos\\app' } },
  ]
  const repos = [repo('c1', 'app', { compartilhadoDe: 'empresa' })]

  it('lista a conta ligada com o endereco, a pasta e a copia na lateral', () => {
    const l = listasDaGaveta(entrada({ perfis: comRede, repos }))
    expect(l.compartilhados).toEqual([
      { perfilId: 'empresa', conta: 'Empresa', url: 'https://exemplo.test/time/app.git', pasta: 'D:\\repos\\app', repoId: 'c1' },
    ])
    expect(l.mostrarCompartilhado).toBe(true)
  })

  it('copia ainda nao baixada: repoId nulo', () => {
    expect(listasDaGaveta(entrada({ perfis: comRede })).compartilhados[0]?.repoId).toBeNull()
  })

  it('a caixa fica sem busca mesmo sem conta ligada; com busca so se casar', () => {
    expect(listasDaGaveta(entrada()).mostrarCompartilhado).toBe(true)
    expect(listasDaGaveta(entrada({ termo: 'quadro' })).mostrarCompartilhado).toBe(false)
    expect(listasDaGaveta(entrada({ perfis: comRede, termo: 'exemplo.test' })).mostrarCompartilhado).toBe(true)
  })
})

describe('listasVazias e ramoCurto', () => {
  it('vazias quando nenhuma lista tem item', () => {
    expect(listasVazias(listasDaGaveta(entrada()))).toBe(true)
    expect(listasVazias(listasDaGaveta(entrada({ quadros: [quadro('q1')], repos: [repo('r1', 'a')] })))).toBe(false)
  })

  it('tira o prefixo lousa/ do ramo', () => {
    expect(ramoCurto('lousa/claude-3')).toBe('claude-3')
    expect(ramoCurto('main')).toBe('main')
  })
})
