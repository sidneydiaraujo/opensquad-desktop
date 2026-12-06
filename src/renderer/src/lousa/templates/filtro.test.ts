import { describe, expect, it } from 'vitest'
import { TEMPLATES } from '../../../../shared/templates'
import { filtrarTemplates, semAcento } from './filtro'

const ids = (busca: string, chip: Parameters<typeof filtrarTemplates>[2] = 'todos'): string[] =>
  filtrarTemplates(TEMPLATES, busca, chip).map((t) => t.id)

describe('filtrarTemplates', () => {
  it('sem busca e no chip Todos mostra os 12 na ordem', () => {
    expect(ids('')).toEqual(TEMPLATES.map((t) => t.id))
    expect(ids('   ')).toHaveLength(12)
  })

  it('casa o nome sem acento e sem caixa', () => {
    expect(semAcento('Painél ÁGIL')).toBe('painel agil')
    expect(ids('RETROSPECTIVA')).toEqual(['retro'])
    expect(ids('painel')).toContain('status')
  })

  it('casa palavra do resumo e exige todas as palavras', () => {
    expect(ids('quadrantes')).toEqual(['matriz'])
    expect(ids('cartões colunas')).toEqual(expect.arrayContaining(['kanban', 'roadmap']))
    expect(ids('cartoes quadrantes')).toEqual([])
  })

  it('o chip filtra pela categoria e junta com a busca', () => {
    expect(ids('', 'retros')).toEqual(['retro'])
    expect(ids('', 'paineis')).toEqual(['status'])
    expect(ids('', 'fluxos').every((id) => TEMPLATES.find((t) => t.id === id)!.categoria === 'fluxos')).toBe(true)
    expect(ids('mental', 'planejar')).toEqual([])
    expect(ids('mental', 'fluxos')).toEqual(['mapaMental'])
  })
})
