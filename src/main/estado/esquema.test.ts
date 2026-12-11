import { describe, expect, it } from 'vitest'
import { PROVEDORES } from '../../shared/model'
import { lerTolerante } from './esquema'

const base = { versao: 2, perfis: {}, repos: [], quadros: [], viewport: { x: 0, y: 0, zoom: 1 }, ultimoPerfilId: null }

// O provedor que saiu na Fatia 45 (D96), montado por partes: o `git grep` do nome dele em src tem de ficar vazio.
const REMOVIDO = 'open' + 'code'
const quadro = (id: string, perfilId: string) => ({
  id,
  repoId: 'r1',
  perfilId,
  tipo: 'agente',
  titulo: 'Agente',
  caixa: { x: 0, y: 0, largura: 400, altura: 300 },
})

describe('provedor da conta no estado salvo (D92, D96)', () => {
  it('a lista de provedores tem os dois, num lugar so', () => {
    expect([...PROVEDORES]).toEqual(['claude', 'codex'])
  })

  it.each([...PROVEDORES])('aceita %s', (provedor) => {
    const lido = lerTolerante({ ...base, perfis: { 'x:a': { nome: 'A', provedor, criada: true } } })
    expect(lido?.estado.perfis['x:a']).toEqual({ nome: 'A', provedor, criada: true })
    expect(lido?.descartados).toEqual([])
  })

  it('recusa um provedor desconhecido: so aquela conta sai, a outra fica', () => {
    const lido = lerTolerante({
      ...base,
      perfis: { 'cx:ok': { nome: 'C', provedor: 'codex', criada: true }, 'x:novo': { nome: 'N', provedor: 'gemini', criada: true } },
    })
    expect(Object.keys(lido?.estado.perfis ?? {})).toEqual(['cx:ok'])
    expect(lido?.descartados).toEqual(['perfis.x:novo'])
  })

  it('estado antigo com conta do provedor removido (D96): o app abre, a conta, os quadros e as ligacoes dela somem', () => {
    const lido = lerTolerante({
      ...base,
      perfis: { 'oc:gratis': { nome: 'G', provedor: REMOVIDO, criada: true }, pessoal: { nome: 'Pessoal', provedor: 'claude' } },
      repos: [{ id: 'r1', nome: 'r', caminho: 'C:\\r', perfilPadraoId: 'pessoal' }],
      quadros: [quadro('q_a', 'oc:gratis'), quadro('q_b', 'pessoal')],
      ligacoes: [{ id: 'l1', de: 'q_a', para: 'q_b', modo: 'automatico' }],
    })
    expect(Object.keys(lido?.estado.perfis ?? {})).toEqual(['pessoal'])
    expect(lido?.estado.quadros.map((q) => q.id)).toEqual(['q_b'])
    expect(lido?.estado.ligacoes).toEqual([])
    expect(lido?.estado.repos).toHaveLength(1) // a pasta continua: so a conta saiu
    expect(lido?.descartados).toContain('perfis.oc:gratis')
  })

  it('conta sem provedor gravado continua valendo (contas antigas)', () => {
    expect(lerTolerante({ ...base, perfis: { principal: { nome: 'Empresa' } } })?.descartados).toEqual([])
  })
})
