import { describe, expect, it } from 'vitest'
import type { Bloco, OrigemBloco } from '../../../../shared/blocos'
import type { Op } from '../../../../shared/blocos/ops'
import { fraseDoLote, lotesDoAgente, somarLotes } from './lotes'

const sticky = (id: string, origem: OrigemBloco): Bloco => ({
  id, caixa: { x: 0, y: 0, largura: 200, altura: 200 }, z: 0, rev: 0, origem, tipo: 'sticky', texto: id, cor: 'amarelo',
})
const criar = (id: string, origem: OrigemBloco): Op => ({ op: 'criar', bloco: sticky(id, origem) })
const agente = (quadroId: string, lote: string): OrigemBloco => ({ de: 'agente', quadroId, lote })

describe('lotesDoAgente', () => {
  it('agrupa por lote e ignora o que é do usuário ou de template', () => {
    const ops: Op[] = [
      criar('b1', agente('a1', 'l_1')),
      criar('b2', { de: 'usuario' }),
      criar('b3', agente('a1', 'l_1')),
      criar('b4', { de: 'template', templateId: 'kanban' }),
      criar('b5', agente('a2', 'l_2')),
      { op: 'remover', ids: ['b9'] },
    ]
    expect(lotesDoAgente(ops)).toEqual([
      { quadroId: 'a1', lote: 'l_1', ids: ['b1', 'b3'] },
      { quadroId: 'a2', lote: 'l_2', ids: ['b5'] },
    ])
  })

  it('sem bloco de agente: nada', () => {
    expect(lotesDoAgente([criar('b1', { de: 'usuario' }), { op: 'mover', caixas: [] }])).toEqual([])
  })
})

describe('somarLotes', () => {
  it('chamadas seguidas do mesmo agente somam num aviso só; outro agente tem o seu', () => {
    const um = somarLotes([], [{ quadroId: 'a1', lote: 'l_1', ids: ['b1', 'b2'] }], new Set())
    const dois = somarLotes(um.avisos, [{ quadroId: 'a1', lote: 'l_2', ids: ['b3'] }, { quadroId: 'a2', lote: 'l_3', ids: ['b4'] }], um.vistos)
    expect(dois.avisos).toEqual([
      { quadroId: 'a1', lotes: ['l_1', 'l_2'], ids: ['b1', 'b2', 'b3'] },
      { quadroId: 'a2', lotes: ['l_3'], ids: ['b4'] },
    ])
  })

  it('lote já visto (o Ctrl+Z depois do Desfazer) não avisa de novo', () => {
    const r = somarLotes([], [{ quadroId: 'a1', lote: 'l_1', ids: ['b1'] }], new Set(['l_1']))
    expect(r.avisos).toEqual([])
  })

  it('frase no singular e no plural', () => {
    expect(fraseDoLote('Revisor', 1)).toBe('Revisor criou 1 bloco')
    expect(fraseDoLote('Revisor', 5)).toBe('Revisor criou 5 blocos')
  })
})
