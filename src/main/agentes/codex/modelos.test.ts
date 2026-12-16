import { describe, expect, it } from 'vitest'
import { lerModelos, ModelosCodex, TETO_MODELOS, type DiscoModelos } from './modelos'

const nivel = (effort: string): { effort: string; description: string } => ({ effort, description: 'x' })
const modelo = (slug: string, extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  slug,
  display_name: slug.toUpperCase(),
  visibility: 'list',
  priority: 1,
  default_reasoning_level: 'low',
  supported_reasoning_levels: [nivel('low'), nivel('high'), nivel('ultra')],
  base_instructions: 'texto longo que nao sai daqui',
  ...extra,
})
const arquivo = (models: unknown[]): string => JSON.stringify({ identity: 'conta-secreta', models })

describe('lerModelos', () => {
  it('so nome, niveis e padrao, na ordem do Codex', () => {
    const texto = arquivo([modelo('gpt-b', { priority: 2 }), modelo('gpt-a', { priority: 1 })])
    const lidos = lerModelos(texto)
    expect(lidos).toEqual([
      { id: 'gpt-a', nome: 'GPT-A', esforcos: ['low', 'high', 'ultra'], padrao: 'low' },
      { id: 'gpt-b', nome: 'GPT-B', esforcos: ['low', 'high', 'ultra'], padrao: 'low' },
    ])
    expect(JSON.stringify(lidos)).not.toContain('conta-secreta')
    expect(JSON.stringify(lidos)).not.toContain('base_instructions')
  })

  it('fora: escondido, nome que nao cabe na linha de comando, sem nivel conhecido, repetido', () => {
    const texto = arquivo([
      modelo('gpt-ok'),
      modelo('gpt-oculto', { visibility: 'hide' }),
      modelo('gpt ok; rm', {}),
      modelo('"aspas"'),
      modelo('gpt-sem-nivel', { supported_reasoning_levels: [nivel('mega')] }),
      modelo('gpt-ok', { priority: 9 }),
    ])
    expect(lerModelos(texto).map((m) => m.id)).toEqual(['gpt-ok'])
  })

  it('nivel desconhecido sai da lista; padrao desconhecido vira null', () => {
    const texto = arquivo([modelo('gpt-x', { supported_reasoning_levels: [nivel('mega'), nivel('medium')], default_reasoning_level: 'mega' })])
    expect(lerModelos(texto)).toEqual([{ id: 'gpt-x', nome: 'GPT-X', esforcos: ['medium'], padrao: null }])
  })

  it('arquivo quebrado ou de outro formato: lista vazia', () => {
    expect(lerModelos('{"models": [')).toEqual([])
    expect(lerModelos('[]')).toEqual([])
    expect(lerModelos('{"models": 3}')).toEqual([])
  })
})

describe('ModelosCodex', () => {
  const disco = (texto: string, mudou = 1, tamanho = 100): DiscoModelos & { leituras: number } => {
    const d = {
      leituras: 0,
      estado: () => ({ mudou, tamanho }),
      ler: () => {
        d.leituras++
        return texto
      },
    }
    return d
  }

  it('le uma vez e de novo so quando o arquivo muda', () => {
    const d = disco(arquivo([modelo('gpt-a')]))
    const modelos = new ModelosCodex(d)
    expect(modelos.daConta('C:/h').map((m) => m.id)).toEqual(['gpt-a'])
    modelos.daConta('C:/h')
    expect(d.leituras).toBe(1)
  })

  it('sem arquivo, grande demais ou erro de leitura: vazio, sem lancar', () => {
    expect(new ModelosCodex({ estado: () => null, ler: () => '' }).daConta('C:/h')).toEqual([])
    expect(new ModelosCodex(disco('{}', 1, TETO_MODELOS + 1)).daConta('C:/h')).toEqual([])
    const quebra: DiscoModelos = {
      estado: () => ({ mudou: 1, tamanho: 1 }),
      ler: () => {
        throw new Error('EBUSY')
      },
    }
    expect(new ModelosCodex(quebra).daConta('C:/h')).toEqual([])
  })
})
