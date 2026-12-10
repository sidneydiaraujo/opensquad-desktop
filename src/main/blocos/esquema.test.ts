import { describe, expect, it } from 'vitest'
import type { Bloco } from '../../shared/blocos'
import { lerBlocos, migrarBlocos, passaDoLimite, SchemaBloco, SchemaOps } from './esquema'

const sticky = (id: string, extra: Record<string, unknown> = {}) => ({
  id, tipo: 'sticky', caixa: { x: 0, y: 0, largura: 100, altura: 80 }, z: 0, rev: 0, origem: { de: 'usuario' },
  texto: 'oi', cor: 'amarelo', ...extra,
})

describe('lerBlocos', () => {
  it('bloco ruim sai e o resto fica', () => {
    const r = lerBlocos({ versao: 1, blocos: [sticky('a'), { id: 'x', tipo: 'nada' }, sticky('b')], conectores: [] })
    expect(r.doc.blocos.map((b) => b.id)).toEqual(['a', 'b'])
    expect(r.descartados).toBe(1)
    expect(r.soLeitura).toBe(false)
  })
  it('id repetido e conector solto saem', () => {
    const k = { id: 'k', de: { tipo: 'bloco', id: 'a' }, para: { tipo: 'bloco', id: 'sumiu' }, cor: 'cinza', estilo: 'reto', traco: 'cheio', setas: 'fim', origem: { de: 'usuario' } }
    const r = lerBlocos({ versao: 1, blocos: [sticky('a'), sticky('a')], conectores: [k] })
    expect(r.doc.blocos).toHaveLength(1)
    expect(r.doc.conectores).toHaveLength(0)
    expect(r.descartados).toBe(2)
  })
  it('texto com ESC chega limpo', () => {
    const r = lerBlocos({ versao: 1, blocos: [sticky('a', { texto: 'a\u001b[201~b\r\nc' })], conectores: [] })
    expect(r.doc.blocos[0]).toMatchObject({ texto: 'a[201~b\nc' })
  })
  it('versao 2 = so leitura, lendo do jeito que da', () => {
    const r = lerBlocos({ versao: 2, blocos: [sticky('a')], conectores: [] })
    expect(r.soLeitura).toBe(true)
    expect(r.doc.blocos).toHaveLength(1)
  })
  it('o que nao e documento lanca', () => {
    expect(() => lerBlocos([])).toThrow()
    expect(() => lerBlocos({ blocos: [] })).toThrow()
    expect(() => lerBlocos({ versao: 0 })).toThrow()
    expect(() => lerBlocos(null)).toThrow()
  })
  it('migrarBlocos so aceita a versao 1', () => {
    expect(migrarBlocos({ versao: 1, blocos: [], conectores: [] })).not.toBeNull()
    expect(migrarBlocos({ versao: 2 })).toBeNull()
  })
})

describe('SchemaBloco', () => {
  const caixa = (largura: number, altura: number, x = 0) => sticky('a', { caixa: { x, y: 0, largura, altura } })
  it('caixa 7x7 recusada, 8x8 aceita', () => {
    expect(SchemaBloco.safeParse(caixa(7, 7)).success).toBe(false)
    expect(SchemaBloco.safeParse(caixa(8, 8)).success).toBe(true)
  })
  it('coordenada infinita ou de 1e7 recusada', () => {
    expect(SchemaBloco.safeParse(caixa(10, 10, Infinity)).success).toBe(false)
    expect(SchemaBloco.safeParse(caixa(10, 10, 1e7)).success).toBe(false)
    expect(SchemaBloco.safeParse(caixa(10, 10, 1_000_000)).success).toBe(true)
  })
  it('fonte e opcional e so aceita os papeis da lista', () => {
    expect(SchemaBloco.safeParse(sticky('a')).success).toBe(true)
    expect(SchemaBloco.safeParse(sticky('a', { fonte: 'serifa' })).success).toBe(true)
    expect(SchemaBloco.safeParse(sticky('a', { fonte: 'Comic Sans' })).success).toBe(false)
  })
  it('texto acima do teto do tipo recusado', () => {
    expect(SchemaBloco.safeParse(sticky('a', { texto: 'x'.repeat(1001) })).success).toBe(false)
    expect(SchemaBloco.safeParse(sticky('a', { texto: 'x'.repeat(1000) })).success).toBe(true)
  })
})

describe('SchemaOps e passaDoLimite', () => {
  it('lista vazia e acima de 200 recusadas', () => {
    expect(SchemaOps.safeParse([]).success).toBe(false)
    const op = { op: 'remover', ids: ['a'] }
    expect(SchemaOps.safeParse(Array(200).fill(op)).success).toBe(true)
    expect(SchemaOps.safeParse(Array(201).fill(op)).success).toBe(false)
  })
  it('atualizar com texto maior que o teto do sticky', () => {
    const b = sticky('a') as unknown as Bloco
    const op = { op: 'atualizar', id: 'a', revBase: 0, campos: { texto: 'x'.repeat(1001) } } as const
    expect(passaDoLimite(b, op)).toBe(true)
    expect(passaDoLimite(b, { ...op, campos: { texto: 'x' } })).toBe(false)
    expect(passaDoLimite(undefined, op)).toBe(false)
  })
})

describe('SchemaOps: ajustarConector (T39.1)', () => {
  const op = (campos: Record<string, unknown>) => [{ op: 'ajustarConector', id: 'k1', campos }]
  it('aceita cada campo da lista e rotulo vazio', () => {
    for (const campos of [{ cor: 'rosa' }, { estilo: 'cotovelo' }, { traco: 'tracejado' }, { setas: 'inicio' }, { rotulo: '' }, { rotulo: 'usa' }]) {
      expect(SchemaOps.safeParse(op(campos)).success).toBe(true)
    }
  })
  it('recusa campos vazios, campo de fora e valor fora da lista', () => {
    expect(SchemaOps.safeParse(op({})).success).toBe(false)
    expect(SchemaOps.safeParse(op({ texto: 'x' })).success).toBe(false)
    expect(SchemaOps.safeParse(op({ cor: 'preto' })).success).toBe(false)
    expect(SchemaOps.safeParse(op({ setas: 'meio' })).success).toBe(false)
  })
  it('rotulo ate 200 letras e limpo de controles', () => {
    expect(SchemaOps.safeParse(op({ rotulo: 'x'.repeat(200) })).success).toBe(true)
    expect(SchemaOps.safeParse(op({ rotulo: 'x'.repeat(201) })).success).toBe(false)
    const r = SchemaOps.parse(op({ rotulo: 'a\u001bb' }))
    expect(r[0]).toMatchObject({ campos: { rotulo: 'ab' } })
  })
})

describe('alinhar: a posicao do texto (T43.1)', () => {
  const lado = { h: 'direita', v: 'baixo' }
  it('um documento com alinhar passa e o campo fica; sem o campo continua valido', () => {
    const r = lerBlocos({ versao: 1, blocos: [sticky('a', { alinhar: lado }), sticky('b')], conectores: [] })
    expect(r.descartados).toBe(0)
    expect(r.doc.blocos[0]).toMatchObject({ alinhar: lado })
    expect(r.doc.blocos[1]).not.toHaveProperty('alinhar')
  })
  it('vale em todo tipo com texto, inclusive o titulo do frame', () => {
    const caixa = { x: 0, y: 0, largura: 100, altura: 80 }
    const comum = { caixa, z: 0, rev: 0, origem: { de: 'usuario' }, alinhar: lado }
    const blocos = [
      { ...comum, id: 'f', tipo: 'forma', forma: 'elipse', texto: '', cor: 'azul', borda: 'azul' },
      { ...comum, id: 't', tipo: 'texto', texto: '', tamanho: 'm' },
      { ...comum, id: 'r', tipo: 'frame', titulo: 'x', cor: 'cinza' },
    ]
    for (const b of blocos) expect(SchemaBloco.safeParse(b).success).toBe(true)
  })
  it('valor fora da lista ou campo a mais e recusado (o bloco ruim sai e o resto fica)', () => {
    for (const ruim of [{ h: 'meio', v: 'baixo' }, { h: 'direita', v: 'esquerda' }, { h: 'direita' }, { h: 'direita', v: 'baixo', x: 1 }, 'direita']) {
      expect(SchemaBloco.safeParse(sticky('a', { alinhar: ruim })).success).toBe(false)
    }
    const r = lerBlocos({ versao: 1, blocos: [sticky('a', { alinhar: { h: 'meio', v: 'baixo' } }), sticky('b')], conectores: [] })
    expect(r.doc.blocos.map((b) => b.id)).toEqual(['b'])
    expect(r.descartados).toBe(1)
  })
  it('o atualizar aceita o campo e recusa valor errado', () => {
    const op = (alinhar: unknown) => [{ op: 'atualizar', id: 'a', revBase: 0, campos: { alinhar } }]
    expect(SchemaOps.safeParse(op(lado)).success).toBe(true)
    expect(SchemaOps.safeParse(op({ h: 'centro', v: 'cima' })).success).toBe(true)
    expect(SchemaOps.safeParse(op({ h: 'centro', v: 'topo' })).success).toBe(false)
  })
})
