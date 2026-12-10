import { describe, expect, it } from 'vitest'
import type { EstadoTela, QuadroSite } from '../../../../shared/model'
import { comSiteNovo, comSono, semSite } from './estadoSites'

const site = (id: string, extra: Partial<QuadroSite> = {}): QuadroSite => ({
  id,
  qual: 'chatgpt',
  conta: 'pessoal',
  caixa: { x: 0, y: 0, largura: 720, altura: 520 },
  ...extra,
})
const estado = (sites?: QuadroSite[]): EstadoTela => ({
  perfis: [],
  repos: [],
  quadros: [],
  viewport: { x: 0, y: 0, zoom: 1 },
  ...(sites ? { sites } : {}),
})

describe('comSiteNovo e semSite', () => {
  it('o site novo entra no fim (mesmo sem lista antes) e nao repete o mesmo id', () => {
    expect(comSiteNovo(estado(), site('a')).sites).toEqual([site('a')])
    expect(comSiteNovo(estado([site('a')]), site('b')).sites?.map((s) => s.id)).toEqual(['a', 'b'])
    expect(comSiteNovo(estado([site('a')]), site('a', { conta: 'outro' })).sites).toEqual([site('a', { conta: 'outro' })])
  })
  it('tirar um id some com ele; id que nao existe nao muda a lista', () => {
    expect(semSite(estado([site('a'), site('b')]), 'a').sites?.map((s) => s.id)).toEqual(['b'])
    expect(semSite(estado([site('a')]), 'x').sites).toHaveLength(1)
  })
})

describe('comSono', () => {
  it('dormir marca; acordar tira a marca', () => {
    const dormindo = comSono(estado([site('a')]), 'a', true)
    expect(dormindo.sites?.[0]?.dormindo).toBe(true)
    const acordado = comSono(dormindo, 'a', false)
    expect(acordado.sites?.[0]).toEqual(site('a'))
    expect('dormindo' in (acordado.sites?.[0] ?? {})).toBe(false)
  })
  it('sem mudanca devolve o mesmo objeto', () => {
    const e = estado([site('a')])
    expect(comSono(e, 'a', false)).toBe(e)
    expect(comSono(e, 'x', true)).toBe(e)
  })
})
