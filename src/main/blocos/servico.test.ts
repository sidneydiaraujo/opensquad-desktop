import { describe, expect, it } from 'vitest'
import type { Bloco } from '../../shared/blocos'
import type { Op } from '../../shared/blocos/ops'
import type { Nota } from '../../shared/model'
import type { DiscoBlocos } from './arquivo'
import { criarServicoBlocos } from './servico'

const sticky = (id: string, texto = 'oi'): Bloco => ({
  id, tipo: 'sticky', caixa: { x: 0, y: 0, largura: 100, altura: 80 }, z: 0, rev: 0, origem: { de: 'usuario' }, texto, cor: 'amarelo',
})

function montar(inicial: string | null, notas?: Nota[], quadros?: () => string[]) {
  let conteudo = inicial
  const isolados: Array<string | null> = []
  const avisos: Op[][] = []
  const gravacoes: string[] = []
  const disco: DiscoBlocos = {
    ler: () => Promise.resolve(conteudo),
    gravar: (t) => {
      conteudo = t
      gravacoes.push(t)
      return Promise.resolve()
    },
    isolar: () => {
      isolados.push(conteudo)
      conteudo = null
      return Promise.resolve()
    },
  }
  const servico = criarServicoBlocos({ disco, avisar: (ops) => avisos.push(ops), ...(notas ? { notas: () => notas } : {}), ...(quadros ? { quadros } : {}) })
  return { servico, isolados, avisos, gravacoes }
}

describe('criarServicoBlocos', () => {
  it('arquivo ausente abre vazio, sem aviso', async () => {
    const { servico } = montar(null)
    expect(await servico.carregar()).toEqual({ aviso: null })
    expect(servico.listar().doc.blocos).toEqual([])
  })

  it('JSON estragado: isola, abre vazio e avisa', async () => {
    const { servico, isolados } = montar('{ nao e json')
    const { aviso } = await servico.carregar()
    expect(aviso).toMatch(/estragado/)
    expect(isolados).toEqual(['{ nao e json'])
    expect(servico.listar().doc.blocos).toEqual([])
  })

  it('aplicar avisa so as ops aceitas, grava ao despejar e a leitura volta igual', async () => {
    const { servico, avisos, gravacoes } = montar(null)
    await servico.carregar()
    const r = servico.aplicar([
      { op: 'criar', bloco: sticky('a') },
      { op: 'criar', bloco: sticky('a') },
      { op: 'mover', caixas: [{ id: 'a', caixa: { x: 5, y: 5, largura: 100, altura: 80 } }] },
    ])
    expect(r.recusadas).toEqual([{ indice: 1, motivo: 'ja-existe' }])
    expect(avisos).toHaveLength(1)
    expect(avisos[0]?.map((o) => o.op)).toEqual(['criar', 'mover'])
    expect(servico.temPendencia()).toBe(true)
    await servico.despejar()
    expect(servico.temPendencia()).toBe(false)
    expect(gravacoes).toHaveLength(1)
    const outro = montar(gravacoes[0] ?? null)
    await outro.servico.carregar()
    expect(outro.servico.listar().doc.blocos[0]?.caixa.x).toBe(5)
  })

  it('so leitura: recusa tudo com aviso e nunca grava', async () => {
    const { servico, avisos, gravacoes } = montar(JSON.stringify({ versao: 2, blocos: [sticky('a')], conectores: [] }))
    const { aviso } = await servico.carregar()
    expect(aviso).toMatch(/mais nova/)
    expect(servico.listar().soLeitura).toBe(true)
    const r = servico.aplicar([{ op: 'criar', bloco: sticky('b') }])
    expect(r.aviso).toBeDefined()
    expect(r.recusadas).toHaveLength(1)
    await servico.despejar()
    expect(avisos).toEqual([])
    expect(gravacoes).toEqual([])
  })

  it('texto acima do teto do tipo (sticky 1000) e recusado, as outras ops seguem', async () => {
    const { servico } = montar(null)
    await servico.carregar()
    servico.aplicar([{ op: 'criar', bloco: sticky('a') }, { op: 'criar', bloco: sticky('b') }])
    const r = servico.aplicar([
      { op: 'atualizar', id: 'a', revBase: 0, campos: { texto: 'x'.repeat(1001) } },
      { op: 'atualizar', id: 'b', revBase: 0, campos: { texto: 'ok' } },
    ])
    expect(r.recusadas).toEqual([{ indice: 0, motivo: 'limite' }])
    expect(servico.listar().doc.blocos.find((b) => b.id === 'b')).toMatchObject({ texto: 'ok', rev: 1 })
  })

  it('documento acima de 8 MB: a chamada inteira e recusada', async () => {
    const { servico } = montar(null)
    await servico.carregar()
    const grande = (id: string): Bloco => ({ ...sticky(id), tipo: 'texto', tamanho: 'm', texto: 'x'.repeat(20000) }) as Bloco
    const lote = (de: number): Op[] => Array.from({ length: 200 }, (_, i) => ({ op: 'criar', bloco: grande(`g${de + i}`) }))
    expect(servico.aplicar(lote(0)).aviso).toBeUndefined() // ~4 MB
    expect(servico.aplicar(lote(200)).aviso).toBeUndefined() // ~8,0 MB, ainda dentro do teto
    const r = servico.aplicar(lote(400)) // passaria de 8 MB
    expect(r.aviso).toMatch(/8 MB/)
    expect(r.recusadas).toHaveLength(200)
    expect(servico.listar().doc.blocos).toHaveLength(400)
  })

  it('T38.7: as notas do estado viram blocos de texto ao carregar e gravam uma vez so', async () => {
    const nota: Nota = { id: 'n-1', texto: 'nota velha', caixa: { x: 40, y: 50, largura: 300, altura: 200 } }
    const primeiro = montar(JSON.stringify({ versao: 1, blocos: [sticky('b_a')], conectores: [] }), [nota])
    await primeiro.servico.carregar()
    const { doc } = primeiro.servico.listar()
    expect(doc.notasMigradas).toBe(true)
    expect(doc.blocos.find((b) => b.id === 'n-1')).toMatchObject({ tipo: 'texto', texto: 'nota velha', caixa: nota.caixa, z: 1 })
    await primeiro.servico.despejar()
    expect(primeiro.gravacoes).toHaveLength(1)
    // ao reabrir com o arquivo gravado, nada muda nem duplica
    const segundo = montar(primeiro.gravacoes[0] ?? null, [nota])
    await segundo.servico.carregar()
    await segundo.servico.despejar()
    expect(segundo.servico.listar().doc.blocos).toHaveLength(2)
    expect(segundo.gravacoes).toHaveLength(0)
  })

  it('T39.1: ao carregar, a linha de um quadro que nao existe mais sai e a tela e avisada', async () => {
    const k = (id: string, quadro: string) => ({
      id, de: { tipo: 'bloco', id: 'b_a' }, para: { tipo: 'quadro', id: quadro }, cor: 'cinza', estilo: 'reto', traco: 'tracejado', setas: 'fim', origem: { de: 'usuario' },
    })
    const arquivo = JSON.stringify({ versao: 1, blocos: [sticky('b_a')], conectores: [k('k1', 'q-vivo'), k('k2', 'q-fechou')] })
    const { servico, avisos, gravacoes } = montar(arquivo, undefined, () => ['q-vivo'])
    await servico.carregar()
    expect(servico.listar().doc.conectores.map((c) => c.id)).toEqual(['k1'])
    expect(avisos).toEqual([[{ op: 'desligar', ids: ['k2'] }]])
    await servico.despejar()
    expect(gravacoes).toHaveLength(1)
  })

  it('T39.1: limparQuadros depois de fechar o quadro; ligar num quadro fechado e recusado', async () => {
    let vivos = ['q1']
    const { servico, avisos } = montar(null, undefined, () => vivos)
    await servico.carregar()
    const linha = (id: string): Op => ({
      op: 'ligar',
      conector: { id, de: { tipo: 'bloco', id: 'a' }, para: { tipo: 'quadro', id: 'q1' }, cor: 'cinza', estilo: 'reto', traco: 'tracejado', setas: 'fim', origem: { de: 'usuario' } },
    })
    expect(servico.aplicar([{ op: 'criar', bloco: sticky('a') }, linha('k1')]).recusadas).toEqual([])
    servico.limparQuadros()
    expect(avisos).toHaveLength(1) // nada a limpar: o quadro segue vivo
    vivos = []
    servico.limparQuadros()
    expect(servico.listar().doc.conectores).toEqual([])
    expect(avisos.at(-1)).toEqual([{ op: 'desligar', ids: ['k1'] }])
    expect(servico.aplicar([linha('k2')]).recusadas).toEqual([{ indice: 0, motivo: 'nao-existe' }])
  })
})
