import { describe, expect, it } from 'vitest'
import { PROVEDORES } from '../../shared/model'
import { lerTolerante } from './esquema'

const base = { versao: 2, perfis: {}, repos: [], quadros: [], viewport: { x: 0, y: 0, zoom: 1 }, ultimoPerfilId: null }

describe('provedor da conta no estado salvo (D92)', () => {
  it('a lista de provedores tem os tres, num lugar so', () => {
    expect([...PROVEDORES]).toEqual(['claude', 'codex', 'opencode'])
  })

  it.each([...PROVEDORES])('aceita %s', (provedor) => {
    const lido = lerTolerante({ ...base, perfis: { 'x:a': { nome: 'A', provedor, criada: true } } })
    expect(lido?.estado.perfis['x:a']).toEqual({ nome: 'A', provedor, criada: true })
    expect(lido?.descartados).toEqual([])
  })

  it('recusa um provedor desconhecido: so aquela conta sai, a outra fica', () => {
    const lido = lerTolerante({
      ...base,
      perfis: { 'oc:gratis': { nome: 'G', provedor: 'opencode', criada: true }, 'x:novo': { nome: 'N', provedor: 'gemini', criada: true } },
    })
    expect(Object.keys(lido?.estado.perfis ?? {})).toEqual(['oc:gratis'])
    expect(lido?.descartados).toEqual(['perfis.x:novo'])
  })

  it('conta sem provedor gravado continua valendo (contas antigas)', () => {
    expect(lerTolerante({ ...base, perfis: { principal: { nome: 'Empresa' } } })?.descartados).toEqual([])
  })
})
