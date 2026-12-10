import { describe, expect, it } from 'vitest'
import { lerTolerante, SchemaEstado } from './esquema'

const base = { versao: 2, perfis: {}, repos: [], quadros: [], viewport: { x: 0, y: 0, zoom: 1 }, ultimoPerfilId: null }
const caixa = { x: 1, y: 2, largura: 300, altura: 200 }
const bom = { id: 's1', qual: 'chatgpt', conta: 'pessoal', caixa }

describe('sites no estado salvo (CG-D)', () => {
  it('estado de antes, sem `sites`, abre sem a chave', () => {
    const lido = lerTolerante(base)
    expect(lido?.estado.sites).toBeUndefined()
    expect(lido?.descartados).toEqual([])
  })

  it('le os quadros de site e guarda de volta', () => {
    const lido = lerTolerante({ ...base, sites: [bom, { ...bom, id: 's2', qual: 'gemini', dormindo: true }] })
    expect(lido?.estado.sites).toHaveLength(2)
    expect(lido?.estado.sites?.[1]).toMatchObject({ qual: 'gemini', dormindo: true })
    expect(SchemaEstado.parse(lido?.estado).sites).toHaveLength(2)
  })

  it('item ruim sai sozinho e o resto fica', () => {
    const lido = lerTolerante({
      ...base,
      sites: [
        bom,
        { ...bom, id: 's2', qual: 'https://evil.io' },
        { ...bom, id: 's3', conta: '../fora' },
        { ...bom, id: 's4', conta: 'Maiuscula' },
        { ...bom, id: 's5', caixa: { x: 1 } },
        { qual: 'gemini', conta: 'a', caixa },
        'lixo',
      ],
    })
    expect(lido?.estado.sites?.map((s) => s.id)).toEqual(['s1'])
    expect(lido?.descartados).toEqual(['sites[1]', 'sites[2]', 'sites[3]', 'sites[4]', 'sites[5]', 'sites[6]'])
  })

  it('`sites` que nao e lista sai inteiro, sem derrubar a lousa', () => {
    const lido = lerTolerante({ ...base, sites: 'x' })
    expect(lido?.estado.sites).toEqual([])
    expect(lido?.descartados).toEqual(['sites'])
  })

  it('o `salvar` nao deixa gravar site com `qual` ou apelido invalido', () => {
    expect(() => SchemaEstado.parse({ ...base, sites: [{ ...bom, qual: 'x' }] })).toThrow()
    expect(() => SchemaEstado.parse({ ...base, sites: [{ ...bom, conta: 'A B' }] })).toThrow()
  })
})
