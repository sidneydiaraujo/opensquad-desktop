import { describe, expect, it } from 'vitest'
import type { Bloco, Caixa, Conector, DocumentoBlocos, OrigemBloco } from '../../../shared/blocos'
import { conectorPadrao } from '../../../shared/blocos/conector'
import { contem } from '../../../shared/blocos/geometria'
import { aplicarOps, type Op } from '../../../shared/blocos/ops'
import { SchemaBloco } from '../../blocos/esquema'
import { LIMITES_CRIAR, MARGEM_FRAME, planejarCriacao, type BlocoPedido, type PedidoCriar } from './criar'
import { cruzam } from './lugar'

const QUADRO: Caixa = { x: 0, y: 0, largura: 600, altura: 400 }
const usuario: OrigemBloco = { de: 'usuario' }
const sticky = (id: string, [x, y]: [number, number], origem: OrigemBloco = usuario): Bloco => ({
  id, caixa: { x, y, largura: 200, altura: 200 }, z: 0, rev: 0, origem, tipo: 'sticky', texto: id, cor: 'amarelo',
})
const frame = (id: string, caixa: Caixa, origem: OrigemBloco = usuario): Bloco => ({ id, caixa, z: -1, rev: 0, origem, tipo: 'frame', titulo: id, cor: 'cinza' })
const aoQuadro = (id: string, bloco: string): Conector => conectorPadrao(id, { tipo: 'quadro', id: 'a1' }, { tipo: 'bloco', id: bloco })
const doc = (blocos: Bloco[] = [], conectores: Conector[] = []): DocumentoBlocos => ({ versao: 1, blocos, conectores })

function contexto(quadros: Caixa[] = [QUADRO]) {
  let n = 0
  return { quadros, quadro: quadros[0] ?? QUADRO, novoId: () => `b_novo${String(++n).padStart(3, '0')}`, lote: 'l_abcdefghij' }
}
const pedido = (p: Partial<PedidoCriar>): PedidoCriar => ({ blocos: [], conectores: [], ...p })
const s = (ref: string, x: number, y: number, extra: Partial<BlocoPedido> = {}): BlocoPedido => ({ ref, tipo: 'sticky', texto: ref, x, y, ...extra })

function ok(d: DocumentoBlocos, p: PedidoCriar, ctx = contexto()) {
  const r = planejarCriacao(d, 'a1', ctx, p)
  if (!r.ok) throw new Error(r.erro)
  return r
}
function erro(d: DocumentoBlocos, p: PedidoCriar): string {
  const r = planejarCriacao(d, 'a1', contexto(), p)
  if (r.ok) throw new Error('esperava recusa')
  return r.erro
}
const criados = (ops: Op[]): Bloco[] => ops.flatMap((o) => (o.op === 'criar' ? [o.bloco] : []))
const ligados = (ops: Op[]): Conector[] => ops.flatMap((o) => (o.op === 'ligar' ? [o.conector] : []))

describe('planejarCriacao: esquema do zero', () => {
  const p = pedido({
    titulo: 'Onboarding',
    blocos: [
      s('ini', 0, 0), s('cad', 260, 0), { ref: 'dec', tipo: 'forma', forma: 'losango', texto: 'Tem conta?', x: 520, y: 0 },
      { ref: 'fim', tipo: 'forma', forma: 'elipse', texto: 'Pronto', x: 520, y: 260 }, { ref: 'nota', tipo: 'texto', texto: 'Obs', x: 0, y: 260 },
    ],
    conectores: [{ de: 'ini', para: 'cad' }, { de: 'cad', para: 'dec' }, { de: 'dec', para: 'fim', rotulo: 'sim' }, { de: 'nota', para: 'ini' }],
  })
  const outro = sticky('b_outro', [700, 0])
  const d = doc([outro])
  const r = ok(d, p, contexto([QUADRO, { x: 0, y: 500, largura: 600, altura: 400 }]))
  const blocos = criados(r.ops)
  const fr = blocos.find((b) => b.id === r.frameId)!

  it('frame novo + 5 blocos, todos dentro do frame, num lote so', () => {
    expect(blocos).toHaveLength(6)
    expect(fr.tipo === 'frame' && fr.titulo).toBe('Onboarding')
    for (const b of blocos) {
      expect(b.origem).toEqual({ de: 'agente', quadroId: 'a1', lote: 'l_abcdefghij' })
      if (b !== fr) expect(contem(fr.caixa, b.caixa)).toBe(true)
    }
    expect(blocos.find((b) => b.id === r.refs.get('ini'))!.caixa).toMatchObject({ x: fr.caixa.x + MARGEM_FRAME, y: fr.caixa.y + MARGEM_FRAME })
  })

  it('4 conectores pelas refs e o frame ligado ao quadro com "criou"', () => {
    const cs = ligados(r.ops)
    expect(cs).toHaveLength(5)
    expect(cs[2]).toMatchObject({ de: { id: r.refs.get('dec') }, para: { id: r.refs.get('fim') }, rotulo: 'sim' })
    expect(cs.at(-1)).toMatchObject({ de: { tipo: 'quadro', id: 'a1' }, para: { tipo: 'bloco', id: r.frameId }, rotulo: 'criou' })
    for (const c of cs) expect(c.origem).toMatchObject({ de: 'agente', lote: 'l_abcdefghij' })
  })

  it('o lugar nao cobre bloco nem quadro, e o frame fica abaixo dos outros', () => {
    for (const c of [outro.caixa, ...contexto([QUADRO, { x: 0, y: 500, largura: 600, altura: 400 }]).quadros]) expect(cruzam(fr.caixa, c)).toBe(false)
    expect(Math.max(...blocos.filter((b) => b !== fr).map((b) => -b.z))).toBeLessThan(-fr.z)
  })

  it('aplicar e depois as inversas volta ao documento de antes', () => {
    const ida = aplicarOps(d, r.ops, { quadros: new Set(['a1']) })
    expect(ida.recusadas).toEqual([])
    const volta = aplicarOps(ida.doc, ida.inversas, { quadros: new Set(['a1']) })
    expect(volta.recusadas).toEqual([])
    expect(volta.doc).toEqual(d)
  })

  it('sem sobreposicao, sem aviso', () => {
    expect(r.avisos).toEqual([])
  })
})

describe('planejarCriacao: regras', () => {
  it('perto fora do alcance e recusado; dentro, o frame nasce perto dele', () => {
    const d = doc([sticky('b_meu', [3000, 3000]), sticky('b_longe', [9000, 0])], [aoQuadro('c_1', 'b_meu')])
    expect(erro(d, pedido({ perto: 'b_longe', blocos: [s('a', 0, 0)] }))).toContain('fora do seu alcance')
    const r = ok(d, pedido({ perto: 'b_meu', blocos: [s('a', 0, 0)] }))
    const fr = criados(r.ops).find((b) => b.id === r.frameId)!
    expect(Math.abs(fr.caixa.x - 3000)).toBeLessThan(800)
  })

  it('frame do usuario ligado e vazio vale; o proprio recebe os blocos e cresce', () => {
    const doUsuario = frame('b_fu', { x: 2000, y: 0, largura: 400, altura: 300 })
    const meu = frame('b_fm', { x: 1000, y: 1000, largura: 400, altura: 300 }, { de: 'agente', quadroId: 'a1', lote: 'l_x' })
    const d = doc([doUsuario, meu], [aoQuadro('c_1', 'b_fu')])
    expect(ok(d, pedido({ frame: 'b_fu', blocos: [s('a', 0, 0)] })).frameId).toBe('b_fu') // vazio e ligado: vale (D81)
    const r = ok(d, pedido({ frame: 'b_fm', blocos: [s('a', 400, 0)] }))
    expect(r.frameId).toBe('b_fm')
    expect(criados(r.ops)).toHaveLength(1)
    const mover = r.ops.find((o) => o.op === 'mover')
    expect(mover).toMatchObject({ caixas: [{ id: 'b_fm', caixa: { largura: 40 + 400 + 200 + 40 } }] })
    expect(ligados(r.ops)).toHaveLength(0) // o frame ja estava ligado (e do agente)
  })

  it('frame vazio que o usuario ligou recebe o desenho; com bloco alheio dentro, ou sem ligar, e recusado', () => {
    const fu = frame('b_fu', { x: 2000, y: 0, largura: 600, altura: 400 })
    const ligado = [aoQuadro('c_1', 'b_fu')]
    const r = ok(doc([fu], ligado), pedido({ frame: 'b_fu', blocos: [s('a', 0, 0)] }))
    expect(r.frameId).toBe('b_fu')
    expect(criados(r.ops)).toHaveLength(1)
    const meuDentro = sticky('b_m', [2100, 100], { de: 'agente', quadroId: 'a1', lote: 'l_x' })
    expect(ok(doc([fu, meuDentro], ligado), pedido({ frame: 'b_fu', blocos: [s('a', 0, 200)] })).frameId).toBe('b_fu')
    const doUsuarioDentro = sticky('b_u', [2100, 100])
    expect(erro(doc([fu, doUsuarioDentro], ligado), pedido({ frame: 'b_fu', blocos: [s('a', 0, 0)] }))).toContain('frame vazio')
    expect(erro(doc([fu], []), pedido({ frame: 'b_fu', blocos: [s('a', 0, 0)] }))).toContain('frame vazio')
    const deOutro = frame('b_fo', { x: 0, y: 0, largura: 400, altura: 300 }, { de: 'agente', quadroId: 'a2', lote: 'l_y' })
    expect(erro(doc([deOutro], [aoQuadro('c_2', 'b_fo')]), pedido({ frame: 'b_fo', blocos: [s('a', 0, 0)] }))).toContain('frame vazio')
  })

  it('ref repetida e ponta desconhecida sao recusadas; ponta no alcance vale', () => {
    const d = doc([sticky('b_u', [3000, 0]), sticky('b_fora', [5000, 0])], [aoQuadro('c_1', 'b_u')])
    expect(erro(d, pedido({ blocos: [s('a', 0, 0), s('a', 300, 0)] }))).toContain('duas vezes')
    expect(erro(d, pedido({ blocos: [s('a', 0, 0)], conectores: [{ de: 'a', para: 'b_fora' }] }))).toContain('"b_fora"')
    const r = ok(d, pedido({ blocos: [s('a', 0, 0)], conectores: [{ de: 'b_u', para: 'a' }] }))
    expect(ligados(r.ops)[0]).toMatchObject({ de: { id: 'b_u' }, para: { id: r.refs.get('a') } })
  })

  it('mais de 40 blocos, nada para criar e template desconhecido sao recusados', () => {
    const muitos = Array.from({ length: LIMITES_CRIAR.blocos + 1 }, (_, i) => s(`r${i}`, i * 10, 0))
    expect(erro(doc(), pedido({ blocos: muitos }))).toContain('No máximo 40 blocos')
    expect(erro(doc(), pedido({}))).toContain('Nada para criar')
    expect(erro(doc(), pedido({ template: 'nao-existe' }))).toContain('não existe')
  })

  it('sobreposicao entre blocos novos vira aviso; posicao negativa vira 0 com aviso', () => {
    const r = ok(doc(), pedido({ blocos: [s('um', 0, 0), s('dois', 100, 100), s('tres', -50, 600)] }))
    expect(r.avisos).toContain('"um" e "dois" se sobrepõem.')
    expect(r.avisos.some((a) => a.includes('negativas'))).toBe(true)
  })

  it('template vem com origem agente e o frame de fora ligado ao quadro', () => {
    const r = ok(doc(), pedido({ template: 'retro' }))
    const blocos = criados(r.ops)
    expect(blocos.length).toBeGreaterThan(3)
    for (const b of blocos) expect(b.origem).toEqual({ de: 'agente', quadroId: 'a1', lote: 'l_abcdefghij' })
    const fora = blocos.find((b) => b.id === r.frameId)!
    for (const b of blocos) expect(contem(fora.caixa, b.caixa)).toBe(true)
    expect(ligados(r.ops).at(-1)).toMatchObject({ de: { tipo: 'quadro' }, para: { id: r.frameId }, rotulo: 'criou' })
    expect(erro(doc(), pedido({ template: 'retro', blocos: [s('a', 0, 0)] }))).toContain('Com template')
  })

  it('texto com ESC chega sem ele; padrao de cor e tamanho do tipo', () => {
    const r = ok(doc(), pedido({ blocos: [s('a', 0, 0, { texto: 'oi\x1b[2Jfim' }), { ref: 'f', tipo: 'forma', x: 300, y: 0 }] }))
    const [, a, f] = criados(r.ops)
    expect(a?.tipo === 'sticky' && a.texto).toBe('oi[2Jfim')
    expect(f).toMatchObject({ tipo: 'forma', forma: 'retangulo', cor: 'azul', caixa: { largura: 220, altura: 140 } })
  })
})

describe('planejarCriacao: alinhar (T43.1)', () => {
  it('o campo vai para o bloco de cada tipo; sem ele, o bloco nasce sem o campo', () => {
    const lado = { h: 'direita', v: 'baixo' } as const
    const r = ok(doc(), pedido({
      blocos: [
        s('a', 0, 0, { alinhar: lado }),
        { ref: 'f', tipo: 'forma', texto: 'f', x: 260, y: 0, alinhar: { h: 'esquerda', v: 'cima' } },
        { ref: 't', tipo: 'texto', texto: 't', x: 0, y: 260, alinhar: { h: 'centro', v: 'meio' } },
        { ref: 'r', tipo: 'frame', titulo: 'r', x: 260, y: 260, alinhar: lado },
        s('sem', 520, 0),
      ],
    }))
    const por = (tipo: string, texto: string): Bloco | undefined => criados(r.ops).find((x) => x.tipo === tipo && (x.tipo === 'frame' ? x.titulo : x.texto) === texto)
    expect(por('sticky', 'a')).toMatchObject({ alinhar: lado })
    expect(por('forma', 'f')).toMatchObject({ alinhar: { h: 'esquerda', v: 'cima' } })
    expect(por('texto', 't')).toMatchObject({ alinhar: { h: 'centro', v: 'meio' } })
    expect(por('frame', 'r')).toMatchObject({ alinhar: lado })
    expect(por('sticky', 'sem')).not.toHaveProperty('alinhar')
    // o que o agente cria precisa passar no formato do disco
    for (const b of criados(r.ops)) expect(SchemaBloco.safeParse(b).success).toBe(true)
  })
})

describe('organizar (Fatia 53)', () => {
  const b = (ref: string, extra: Partial<BlocoPedido> = {}): BlocoPedido => ({ ref, tipo: 'forma', texto: ref, ...extra })
  const p = pedido({ organizar: 'direita', blocos: ['a', 'b', 'c', 'd'].map((r) => b(r)), conectores: [{ de: 'a', para: 'b' }, { de: 'a', para: 'c' }, { de: 'b', para: 'd', rotulo: 'sim' }] })

  it('sem x nem y: nada se cobre, tudo dentro do frame, e as setas seguem o fluxo', () => {
    const r = ok(doc(), p)
    const [fr, ...blocos] = criados(r.ops)
    expect(blocos).toHaveLength(4)
    for (const x of blocos) {
      expect(contem(fr!.caixa, x.caixa)).toBe(true)
      for (const y of blocos) if (x !== y) expect(cruzam(x.caixa, y.caixa)).toBe(false)
      expect(SchemaBloco.safeParse(x).success).toBe(true)
    }
    expect(ligados(r.ops)[0]).toMatchObject({ de: { lado: 'direita' }, para: { lado: 'esquerda' } })
    const a = aplicarOps(doc(), r.ops, { quadros: new Set(['a1']) })
    expect(a.recusadas).toEqual([])
    expect(aplicarOps(a.doc, a.inversas).doc.blocos).toEqual([])
  })
  it('num frame que ja tem algo: entra embaixo, o frame cresce e o que havia nao se mexe', () => {
    const meu: OrigemBloco = { de: 'agente', quadroId: 'a1', lote: 'l_velho' }
    const d = doc([frame('b_f', { x: 1000, y: 0, largura: 400, altura: 300 }, meu), sticky('b_s', [1040, 40], meu)], [aoQuadro('k', 'b_f')])
    const r = ok(d, { ...p, frame: 'b_f' })
    const depois = aplicarOps(d, r.ops, { quadros: new Set(['a1']) }).doc.blocos
    const fr = depois.find((x) => x.id === 'b_f')!
    expect(depois.find((x) => x.id === 'b_s')!.caixa).toMatchObject({ x: 1040, y: 40 })
    for (const x of criados(r.ops)) {
      expect(contem(fr.caixa, x.caixa)).toBe(true)
      expect(cruzam(x.caixa, sticky('b_s', [1040, 40]).caixa)).toBe(false)
    }
  })
  it('sem x e y e sem organizar, explica como acertar; frame dentro tambem', () => {
    expect(erro(doc(), pedido({ blocos: [b('a')] }))).toContain('organizar')
    expect(erro(doc(), pedido({ organizar: 'mapa', blocos: [{ ref: 'f', tipo: 'frame', titulo: 'x' }] }))).toContain('não mande frames')
  })
  it('letra, negrito e etiquetas valem; a letra encolhe ate caber', () => {
    const novos = criados(ok(doc(), pedido({ blocos: [s('a', 0, 0, { letra: 28, negrito: true, etiquetas: ['urgente'] })] })).ops)
    expect(novos[1]).toMatchObject({ escala: 2, negrito: true, etiquetas: ['urgente'], caber: true })
  })
})
