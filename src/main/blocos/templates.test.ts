// Os 12 templates instanciados passam no zod do main e entram num documento vazio sem recusa (F5, T41.2).
import { describe, expect, it } from 'vitest'
import { documentoVazio } from '../../shared/blocos'
import { aplicarOps, type Op } from '../../shared/blocos/ops'
import { TEMPLATES } from '../../shared/templates'
import { instanciar } from '../../shared/templates/instanciar'
import { SchemaOps } from './esquema'

describe.each(TEMPLATES.map((t) => [t.id, t] as const))('template %s no main', (_id, t) => {
  const { blocos, conectores } = instanciar(t, { x: -4000, y: 2500 }, { menor: 0, maior: 0 })
  const ops: Op[] = [
    ...blocos.map((bloco): Op => ({ op: 'criar', bloco })),
    ...conectores.map((conector): Op => ({ op: 'ligar', conector })),
  ]

  it('passa no SchemaOps', () => {
    const r = SchemaOps.safeParse(ops)
    expect(r.success, JSON.stringify(r.error?.issues[0])).toBe(true)
  })

  it('o aplicarOps aceita tudo num documento vazio', () => {
    const r = aplicarOps(documentoVazio(), ops, { quadros: new Set() })
    expect(r.recusadas).toEqual([])
    expect(r.doc.blocos).toHaveLength(t.blocos.length)
    expect(r.doc.conectores).toHaveLength(t.ligacoes.length)
  })
})
