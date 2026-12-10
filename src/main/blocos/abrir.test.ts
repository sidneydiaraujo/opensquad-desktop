import { describe, expect, it } from 'vitest'
import type { Bloco, DocumentoBlocos } from '../../shared/blocos'
import { contextoDaSelecao } from '../../shared/blocos/contexto'
import type { Op } from '../../shared/blocos/ops'
import type { Quadro } from '../../shared/model'
import { AVISO_BLOCO_SAIU, AVISO_CODEX_ABRIR, ligarBlocoAoAgente, type DepsAbrir } from './abrir'

const sticky = (id: string, texto: string, x = 0): Bloco => ({
  id, tipo: 'sticky', texto, cor: 'amarelo', z: 0, rev: 0, origem: { de: 'usuario' },
  caixa: { x, y: 0, largura: 200, altura: 120 },
})
const DOC: DocumentoBlocos = { versao: 1, blocos: [sticky('b_a', 'Planejar a viagem')], conectores: [] }
const quadro = (id: string, perfilId: string): Quadro => ({
  id, repoId: 'r1', perfilId, tipo: 'agente', titulo: id, caixa: { x: 0, y: 0, largura: 600, altura: 400 },
})

function falsas(doc: DocumentoBlocos = DOC) {
  const aplicadas: Op[][] = []
  const fila: [string, string][] = []
  const deps: DepsAbrir = {
    doc: () => doc,
    aplicar: (ops) => (aplicadas.push(ops), { inversas: [], recusadas: [] }),
    provedor: (p) => (p === 'pessoal' ? 'claude' : p === 'codex' ? 'codex' : p === 'opencode' ? 'opencode' : null),
    enfileirar: async (id, texto) => void fila.push([id, texto]),
  }
  return { deps, aplicadas, fila }
}

const ligacao = (ops: Op[] | undefined, quadroId: string): void => {
  expect(ops).toHaveLength(1)
  const op = ops?.[0]
  if (op?.op !== 'ligar') throw new Error('devia ser ligar')
  expect(op.conector).toMatchObject({
    de: { tipo: 'bloco', id: 'b_a' }, para: { tipo: 'quadro', id: quadroId }, rotulo: 'contexto', traco: 'tracejado',
  })
}

describe('ligarBlocoAoAgente', () => {
  it('Claude: uma linha e a tarefa na fila com o texto do bloco', async () => {
    const { deps, aplicadas, fila } = falsas()
    expect(await ligarBlocoAoAgente(deps, 'b_a', quadro('q_c', 'pessoal'))).toBeNull()
    expect(aplicadas).toHaveLength(1)
    ligacao(aplicadas[0], 'q_c')
    const c = contextoDaSelecao(DOC, ['b_a'])
    if (!c.ok) throw new Error('o contexto devia dar certo')
    expect(fila).toEqual([['q_c', c.texto]])
  })

  it('Codex: a linha sem tarefa, com aviso', async () => {
    const { deps, aplicadas, fila } = falsas()
    expect(await ligarBlocoAoAgente(deps, 'b_a', quadro('q_x', 'codex'))).toBe(AVISO_CODEX_ABRIR)
    ligacao(aplicadas[0], 'q_x')
    expect(fila).toEqual([])
  })

  it('OpenCode (D92): a linha sem tarefa, com o aviso dele', async () => {
    const { deps, aplicadas, fila } = falsas()
    const aviso = await ligarBlocoAoAgente(deps, 'b_a', quadro('q_o', 'opencode'))
    expect(aviso).toBe('No OpenCode a tarefa não vai sozinha: quando ele abrir, selecione o bloco e use Mandar ao agente.')
    ligacao(aplicadas[0], 'q_o')
    expect(fila).toEqual([])
  })

  it('bloco que saiu: nada acontece, com aviso', async () => {
    const { deps, aplicadas, fila } = falsas()
    expect(await ligarBlocoAoAgente(deps, 'b_sumiu', quadro('q_c', 'pessoal'))).toBe(AVISO_BLOCO_SAIU)
    expect(aplicadas).toEqual([])
    expect(fila).toEqual([])
  })

  it('grande: a linha sem tarefa, com o aviso de grande', async () => {
    const enorme = sticky('b_a', 'x'.repeat(1000))
    const vizinhos = Array.from({ length: 60 }, (_, i) => sticky(`b_${i}`, `n${i}`, i * 10))
    const doc: DocumentoBlocos = {
      versao: 1,
      blocos: [enorme, ...vizinhos],
      conectores: vizinhos.map((v, i) => ({
        id: `c_${i}`, de: { tipo: 'bloco', id: 'b_a' }, para: { tipo: 'bloco', id: v.id },
        cor: 'cinza', estilo: 'curvo', traco: 'cheio', setas: 'fim', origem: { de: 'usuario' },
      })),
    }
    const { deps, aplicadas, fila } = falsas(doc)
    expect(await ligarBlocoAoAgente(deps, 'b_a', quadro('q_c', 'pessoal'))).toMatch(/^Grande demais para mandar \(61 blocos/)
    ligacao(aplicadas[0], 'q_c')
    expect(fila).toEqual([])
  })

  it('o aviso do servico (so leitura) vai junto e a tarefa segue', async () => {
    const { deps, fila } = falsas()
    deps.aplicar = () => ({ inversas: [], recusadas: [], aviso: 'Lousa só para leitura.' })
    expect(await ligarBlocoAoAgente(deps, 'b_a', quadro('q_c', 'pessoal'))).toBe('Lousa só para leitura.')
    expect(fila).toHaveLength(1)
  })
})
