import { describe, expect, it } from 'vitest'
import type { Caixa, DocumentoBlocos } from '../../../shared/blocos'
import { aplicarOps, type Op } from '../../../shared/blocos/ops'
import type { RespostaAplicar } from '../../../shared/ipcBlocos'
import { Tomada } from '../../montar/tomada'
import { AINDA_ABRINDO, ferramentasDeBlocos, ferramentasPelaPorta, type AcessoBlocos } from './ferramentas'

const QUADRO: Caixa = { x: 0, y: 0, largura: 600, altura: 400 }

/** Uma lousa em memoria: aplica de verdade e guarda os lotes que chegaram. */
function lousa(opcoes: { aviso?: string } = {}) {
  let doc: DocumentoBlocos = { versao: 1, blocos: [], conectores: [] }
  const lotes: Op[][] = []
  const acesso: AcessoBlocos = {
    doc: () => doc,
    aplicar: (ops): RespostaAplicar => {
      lotes.push(ops)
      if (opcoes.aviso) return { inversas: [], recusadas: ops.map((_, indice) => ({ indice, motivo: 'limite' })), aviso: opcoes.aviso }
      const r = aplicarOps(doc, ops)
      doc = r.doc
      return { inversas: r.inversas, recusadas: r.recusadas }
    },
    quadros: () => [QUADRO],
    caixaDo: (id) => (id === 'a1' ? QUADRO : undefined),
  }
  let n = 0
  const f = ferramentasDeBlocos(acesso, 'a1', () => `b_novo${String(++n).padStart(3, '0')}`)
  return { f, lotes, doc: () => doc }
}

const DOIS = { blocos: [{ ref: 'inicio', tipo: 'sticky' as const, texto: 'Início', x: 0, y: 0 }, { ref: 'fim', tipo: 'sticky' as const, texto: 'Fim', x: 300, y: 0 }], conectores: [{ de: 'inicio', para: 'fim' }] }

describe('ferramentasDeBlocos (T42.4)', () => {
  it('criar_blocos aplica num lote só e responde o id de cada ref', async () => {
    const l = lousa()
    const r = await l.f.criarBlocos(DOIS)
    expect(l.lotes).toHaveLength(1)
    expect(r.erro).toBeUndefined()
    expect(r.texto).toMatch(/inicio → b_novo\d+/)
    expect(r.texto).toMatch(/fim → b_novo\d+/)
    // o frame novo, os dois stickies, o conector entre eles e a linha do frame ao quadro
    expect(l.doc().blocos.map((b) => b.tipo).sort()).toEqual(['frame', 'sticky', 'sticky'])
    const lote = l.doc().blocos.map((b) => (b.origem.de === 'agente' ? b.origem.lote : null))
    expect(new Set(lote).size).toBe(1)
  })

  it('depois de criar, ler mostra os blocos e atualizar muda o que o agente fez', async () => {
    const l = lousa()
    await l.f.criarBlocos(DOIS)
    const sticky = l.doc().blocos.find((b) => b.tipo === 'sticky')
    expect((await l.f.ler(1)).texto).toContain(sticky?.id ?? '?')
    const r = await l.f.atualizarBlocos([{ id: sticky?.id ?? '', rev: 0, texto: 'Começo' }])
    expect(r.texto).toContain('ok (rev 1)')
    expect(l.doc().blocos.find((b) => b.id === sticky?.id)).toMatchObject({ texto: 'Começo', rev: 1 })
  })

  it('lousa só de leitura: "Nada foi criado", com erro', async () => {
    const r = await lousa({ aviso: 'A lousa está só de leitura.' }).f.criarBlocos(DOIS)
    expect(r).toEqual({ texto: '[Mãozinha] Nada foi criado. A lousa está só de leitura.', erro: true })
  })

  it('pedido recusado no planejamento não chega a aplicar', async () => {
    const l = lousa()
    const r = await l.f.criarBlocos({ blocos: [], conectores: [] })
    expect(r.erro).toBe(true)
    expect(l.lotes).toEqual([])
  })

  it('quadro que não está na lousa: recusa', async () => {
    const acesso: AcessoBlocos = { doc: () => ({ versao: 1, blocos: [], conectores: [] }), aplicar: () => ({ inversas: [], recusadas: [] }), quadros: () => [], caixaDo: () => undefined }
    const r = await ferramentasDeBlocos(acesso, 'sumiu').criarBlocos(DOIS)
    expect(r).toMatchObject({ erro: true, texto: expect.stringContaining('não está na lousa') })
  })
})

describe('ferramentasPelaPorta (T42.4)', () => {
  it('antes de ligar responde que a lousa ainda está abrindo; depois, usa a lousa', async () => {
    const porta = new Tomada<AcessoBlocos>('a lousa para os agentes')
    const f = ferramentasPelaPorta(porta, 'a1')
    expect(await f.ler(1)).toEqual({ texto: AINDA_ABRINDO, erro: true })
    expect(await f.criarBlocos(DOIS)).toEqual({ texto: AINDA_ABRINDO, erro: true })
    expect(await f.atualizarBlocos([{ id: 'x', rev: 0 }])).toEqual({ texto: AINDA_ABRINDO, erro: true })
    const vazio: DocumentoBlocos = { versao: 1, blocos: [], conectores: [] }
    porta.ligar({ doc: () => vazio, aplicar: () => ({ inversas: [], recusadas: [] }), quadros: () => [QUADRO], caixaDo: () => QUADRO })
    expect((await f.ler(1)).erro).toBeUndefined()
  })
})
