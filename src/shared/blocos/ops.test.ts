import { describe, expect, it } from 'vitest'
import { documentoVazio, fonteDoBloco, LIMITES_BLOCOS, type Bloco, type Conector, type DocumentoBlocos } from '../blocos'
import { aplicarOps, type Op } from './ops'

function congelar<T>(valor: T): T {
  if (valor && typeof valor === 'object') {
    Object.values(valor).forEach(congelar)
    Object.freeze(valor)
  }
  return valor
}

const caixa = (x: number) => ({ x, y: 0, largura: 100, altura: 80 })
const sticky = (id: string, x = 0): Bloco => ({
  id, tipo: 'sticky', caixa: caixa(x), z: 0, rev: 0, origem: { de: 'usuario' }, texto: 'oi', cor: 'amarelo',
})
const forma = (id: string): Bloco => ({
  id, tipo: 'forma', forma: 'retangulo', caixa: caixa(0), z: 1, rev: 0, origem: { de: 'usuario' },
  texto: 'f', cor: 'azul', borda: 'cinza',
})
const liga = (id: string, de: string, para: string): Conector => ({
  id, de: { tipo: 'bloco', id: de }, para: { tipo: 'bloco', id: para }, cor: 'cinza', estilo: 'reto',
  traco: 'cheio', setas: 'fim', origem: { de: 'usuario' },
})
const base = (): DocumentoBlocos => ({
  versao: 1,
  blocos: [sticky('a'), sticky('b', 200), forma('c')],
  conectores: [liga('k1', 'a', 'b'), liga('k2', 'b', 'c')],
})
// a ordem do vetor nao e regra (a tela ordena por z): compara por id
const norm = (d: DocumentoBlocos): DocumentoBlocos => ({
  ...d,
  blocos: [...d.blocos].sort((x, y) => x.id.localeCompare(y.id)),
  conectores: [...d.conectores].sort((x, y) => x.id.localeCompare(y.id)),
})

/** Aplica, aplica as inversas e confere que voltou ao original. */
function idaEVolta(ops: Op[], comparar: (d: DocumentoBlocos) => unknown = (d) => d): DocumentoBlocos {
  const original = congelar(base())
  const ida = aplicarOps(original, ops)
  expect(ida.recusadas).toEqual([])
  expect(ida.doc).not.toEqual(original)
  const volta = aplicarOps(ida.doc, ida.inversas)
  expect(volta.recusadas).toEqual([])
  expect(comparar(norm(volta.doc))).toEqual(comparar(norm(original)))
  return ida.doc
}

describe('aplicarOps: ida e volta', () => {
  it('criar', () => {
    idaEVolta([{ op: 'criar', bloco: sticky('novo') }])
  })
  it('atualizar (so o rev sobe 2: ele nunca volta)', () => {
    const depois = idaEVolta([{ op: 'atualizar', id: 'a', revBase: 0, campos: { texto: 'novo', cor: 'rosa' } }], (d) => ({
      ...d,
      blocos: d.blocos.map((b) => ({ ...b, rev: 0 })),
    }))
    expect(depois.blocos.find((b) => b.id === 'a')).toMatchObject({ texto: 'novo', cor: 'rosa', rev: 1 })
  })
  it('mover', () => {
    idaEVolta([{ op: 'mover', caixas: [{ id: 'a', caixa: caixa(50) }, { id: 'b', caixa: caixa(60) }] }])
  })
  it('remover leva os conectores e a inversa traz de volta', () => {
    const depois = idaEVolta([{ op: 'remover', ids: ['b'] }])
    expect(depois.conectores).toEqual([])
    expect(depois.blocos.map((b) => b.id)).toEqual(['a', 'c'])
  })
  it('ordem', () => {
    idaEVolta([{ op: 'ordem', zs: [{ id: 'a', z: 9 }, { id: 'c', z: -3 }] }])
  })
  it('ligar e desligar', () => {
    idaEVolta([{ op: 'ligar', conector: liga('k3', 'a', 'c') }])
    idaEVolta([{ op: 'desligar', ids: ['k1', 'k2'] }])
  })
  it('varias operacoes: as inversas vem com a ultima primeiro', () => {
    idaEVolta([
      { op: 'criar', bloco: sticky('n') },
      { op: 'ligar', conector: liga('k9', 'n', 'a') },
      { op: 'mover', caixas: [{ id: 'n', caixa: caixa(5) }] },
      { op: 'remover', ids: ['n'] },
      { op: 'mover', caixas: [{ id: 'a', caixa: caixa(77) }] },
    ])
  })
})

describe('aplicarOps: fonte', () => {
  it('bloco sem fonte: a inversa leva a padrao do tipo, explicita, e volta ao padrao', () => {
    const ida = aplicarOps(base(), [{ op: 'atualizar', id: 'a', revBase: 0, campos: { fonte: 'serifa' } }])
    expect(ida.doc.blocos[0]).toMatchObject({ fonte: 'serifa', rev: 1 })
    expect(ida.inversas).toEqual([{ op: 'atualizar', id: 'a', revBase: 1, campos: { fonte: 'manuscrita' } }])
    const volta = aplicarOps(ida.doc, ida.inversas)
    expect(volta.recusadas).toEqual([])
    expect(fonteDoBloco(volta.doc.blocos[0] as Bloco)).toBe('manuscrita')
  })
  it('forma sem fonte volta para leitura; bloco com fonte volta para a dele', () => {
    const f = aplicarOps(base(), [{ op: 'atualizar', id: 'c', revBase: 0, campos: { fonte: 'mono' } }])
    expect(f.inversas[0]).toMatchObject({ campos: { fonte: 'leitura' } })
    const de = aplicarOps(f.doc, [{ op: 'atualizar', id: 'c', revBase: 1, campos: { fonte: 'titulo' } }])
    expect(de.inversas[0]).toMatchObject({ campos: { fonte: 'mono' } })
  })
  it('pedir a fonte padrao num bloco sem fonte nao muda nada', () => {
    const r = aplicarOps(base(), [{ op: 'atualizar', id: 'a', revBase: 0, campos: { fonte: 'manuscrita' } }])
    expect(r.inversas).toEqual([])
    expect(r.doc.blocos[0]?.rev).toBe(0)
  })
})

describe('aplicarOps: alinhar', () => {
  const baixoDireita = { h: 'direita', v: 'baixo' } as const
  it('sticky sem o campo: a inversa leva o padrao do tipo, explicito, e o desfazer volta', () => {
    const ida = aplicarOps(base(), [{ op: 'atualizar', id: 'a', revBase: 0, campos: { alinhar: baixoDireita } }])
    expect(ida.doc.blocos[0]).toMatchObject({ alinhar: baixoDireita, rev: 1 })
    expect(ida.inversas).toEqual([{ op: 'atualizar', id: 'a', revBase: 1, campos: { alinhar: { h: 'esquerda', v: 'cima' } } }])
    const volta = aplicarOps(ida.doc, ida.inversas)
    expect(volta.recusadas).toEqual([])
    expect(volta.doc.blocos[0]).toMatchObject({ alinhar: { h: 'esquerda', v: 'cima' }, rev: 2 })
  })
  it('forma volta para o centro e o meio; bloco ja alinhado volta para o dele', () => {
    const f = aplicarOps(base(), [{ op: 'atualizar', id: 'c', revBase: 0, campos: { alinhar: baixoDireita } }])
    expect(f.inversas[0]).toMatchObject({ campos: { alinhar: { h: 'centro', v: 'meio' } } })
    const de = aplicarOps(f.doc, [{ op: 'atualizar', id: 'c', revBase: 1, campos: { alinhar: { h: 'centro', v: 'cima' } } }])
    expect(de.inversas[0]).toMatchObject({ campos: { alinhar: baixoDireita } })
  })
  it('pedir o alinhamento que o bloco ja tem (gravado ou padrao) nao muda nada', () => {
    const padrao = aplicarOps(base(), [{ op: 'atualizar', id: 'c', revBase: 0, campos: { alinhar: { h: 'centro', v: 'meio' } } }])
    expect(padrao.inversas).toEqual([])
    expect(padrao.doc.blocos[2]?.rev).toBe(0)
  })
  it('um bloco de cada tipo aceita o campo (o frame posiciona o titulo)', () => {
    const doc: DocumentoBlocos = {
      versao: 1,
      blocos: [
        sticky('a'),
        { id: 't', tipo: 'texto', caixa: caixa(0), z: 0, rev: 0, origem: { de: 'usuario' }, texto: '', tamanho: 'm' },
        { id: 'r', tipo: 'frame', caixa: caixa(0), z: 0, rev: 0, origem: { de: 'usuario' }, titulo: 'x', cor: 'cinza' },
      ],
      conectores: [],
    }
    const r = aplicarOps(doc, ['a', 't', 'r'].map((id): Op => ({ op: 'atualizar', id, revBase: 0, campos: { alinhar: baixoDireita } })))
    expect(r.recusadas).toEqual([])
    expect(r.doc.blocos.every((b) => b.alinhar?.h === 'direita')).toBe(true)
  })
})

describe('aplicarOps: regras', () => {
  it('rev sobe so com conteudo; mover e ordem nao sobem', () => {
    const r = aplicarOps(base(), [
      { op: 'mover', caixas: [{ id: 'a', caixa: caixa(7) }] },
      { op: 'ordem', zs: [{ id: 'a', z: 4 }] },
    ])
    expect(r.doc.blocos[0]?.rev).toBe(0)
    const s = aplicarOps(base(), [{ op: 'atualizar', id: 'a', revBase: 0, campos: { texto: 'x' } }])
    expect(s.doc.blocos[0]?.rev).toBe(1)
  })
  it('rev velha e recusada e devolve o atual; as outras seguem', () => {
    const doc = aplicarOps(base(), [{ op: 'atualizar', id: 'a', revBase: 0, campos: { texto: 'x' } }]).doc
    const r = aplicarOps(doc, [
      { op: 'atualizar', id: 'a', revBase: 0, campos: { texto: 'y' } },
      { op: 'mover', caixas: [{ id: 'b', caixa: caixa(1) }] },
    ])
    expect(r.recusadas).toHaveLength(1)
    expect(r.recusadas[0]).toMatchObject({ indice: 0, motivo: 'rev-velha' })
    expect(r.recusadas[0]?.atual).toMatchObject({ id: 'a', texto: 'x', rev: 1 })
    expect(r.doc.blocos.find((b) => b.id === 'b')?.caixa.x).toBe(1)
  })
  it('campo que o tipo nao tem e ignorado', () => {
    const r = aplicarOps(base(), [{ op: 'atualizar', id: 'a', revBase: 0, campos: { forma: 'elipse' } }])
    expect(r.doc.blocos[0]).toEqual(base().blocos[0])
    expect(r.inversas).toEqual([])
  })
  it('id que nao existe', () => {
    const r = aplicarOps(base(), [
      { op: 'atualizar', id: 'zz', revBase: 0, campos: { texto: 'x' } },
      { op: 'mover', caixas: [{ id: 'zz', caixa: caixa(1) }] },
      { op: 'remover', ids: ['zz'] },
      { op: 'ordem', zs: [{ id: 'zz', z: 1 }] },
      { op: 'desligar', ids: ['zz'] },
      { op: 'ligar', conector: liga('k5', 'zz', 'a') },
    ])
    expect(r.recusadas.map((x) => x.motivo)).toEqual(Array(6).fill('nao-existe'))
  })
  it('criar com id repetido e ja-existe; ligar com id repetido tambem', () => {
    const r = aplicarOps(base(), [{ op: 'criar', bloco: sticky('a') }, { op: 'ligar', conector: liga('k1', 'a', 'b') }])
    expect(r.recusadas.map((x) => x.motivo)).toEqual(['ja-existe', 'ja-existe'])
  })
  it('passar de 2000 blocos e limite', () => {
    const cheio: DocumentoBlocos = {
      ...documentoVazio(),
      blocos: Array.from({ length: LIMITES_BLOCOS.blocos }, (_, i) => sticky(`b${i}`)),
    }
    const r = aplicarOps(cheio, [{ op: 'criar', bloco: sticky('extra') }])
    expect(r.recusadas[0]?.motivo).toBe('limite')
    expect(r.doc.blocos).toHaveLength(LIMITES_BLOCOS.blocos)
  })
  it('nunca muda o documento recebido', () => {
    const original = congelar(base())
    expect(() =>
      aplicarOps(original, [
        { op: 'criar', bloco: sticky('n') },
        { op: 'atualizar', id: 'a', revBase: 0, campos: { texto: 'x' } },
        { op: 'mover', caixas: [{ id: 'b', caixa: caixa(3) }] },
        { op: 'remover', ids: ['c'] },
        { op: 'ordem', zs: [{ id: 'a', z: 3 }] },
        { op: 'desligar', ids: ['k1'] },
      ]),
    ).not.toThrow()
  })
})

describe('aplicarOps: ajustarConector (T39.1)', () => {
  const k1 = (d: DocumentoBlocos): Conector | undefined => d.conectores.find((c) => c.id === 'k1')
  it('cada campo muda e a inversa volta o conector identico', () => {
    const campos = [{ cor: 'rosa' }, { estilo: 'curvo' }, { traco: 'tracejado' }, { setas: 'ambas' }, { rotulo: 'usa' }] as const
    for (const c of campos) {
      const depois = idaEVolta([{ op: 'ajustarConector', id: 'k1', campos: c }])
      expect(k1(depois)).toMatchObject(c)
    }
  })
  it('rotulo vazio apaga o campo; a inversa devolve o rotulo antigo', () => {
    const comRotulo = aplicarOps(base(), [{ op: 'ajustarConector', id: 'k1', campos: { rotulo: 'velho' } }]).doc
    const ida = aplicarOps(comRotulo, [{ op: 'ajustarConector', id: 'k1', campos: { rotulo: '' } }])
    expect(k1(ida.doc)).not.toHaveProperty('rotulo')
    expect(ida.inversas).toEqual([{ op: 'ajustarConector', id: 'k1', campos: { rotulo: 'velho' } }])
    expect(k1(aplicarOps(ida.doc, ida.inversas).doc)?.rotulo).toBe('velho')
  })
  it('rotulo que nao existia: a inversa e rotulo vazio e o campo some de novo', () => {
    const ida = aplicarOps(base(), [{ op: 'ajustarConector', id: 'k1', campos: { rotulo: 'novo' } }])
    expect(ida.inversas).toEqual([{ op: 'ajustarConector', id: 'k1', campos: { rotulo: '' } }])
    expect(k1(aplicarOps(ida.doc, ida.inversas).doc)).toEqual(k1(base()))
  })
  it('a inversa leva so os campos que mudaram', () => {
    const r = aplicarOps(base(), [{ op: 'ajustarConector', id: 'k1', campos: { cor: 'cinza', setas: 'nenhuma' } }])
    expect(r.inversas).toEqual([{ op: 'ajustarConector', id: 'k1', campos: { setas: 'fim' } }])
    const nada = aplicarOps(base(), [{ op: 'ajustarConector', id: 'k1', campos: { cor: 'cinza', rotulo: '' } }])
    expect(nada.inversas).toEqual([])
    expect(nada.recusadas).toEqual([])
  })
  it('conector que nao existe e nao-existe; rotulo longo e limite', () => {
    const r = aplicarOps(base(), [
      { op: 'ajustarConector', id: 'zz', campos: { cor: 'rosa' } },
      { op: 'ajustarConector', id: 'k1', campos: { rotulo: 'x'.repeat(LIMITES_BLOCOS.letras.rotulo + 1) } },
    ])
    expect(r.recusadas.map((x) => x.motivo)).toEqual(['nao-existe', 'limite'])
    expect(r.doc).toEqual(base())
  })
})

describe('aplicarOps: pontas do ligar (T39.1)', () => {
  const comQuadro = (id: string, de: Conector['de'], para: Conector['para']): Conector => ({ ...liga(id, 'a', 'b'), de, para })
  it('quadro com quadro e autoligacao sao recusados', () => {
    const r = aplicarOps(base(), [
      { op: 'ligar', conector: comQuadro('k5', { tipo: 'quadro', id: 'q1' }, { tipo: 'quadro', id: 'q2' }) },
      { op: 'ligar', conector: liga('k6', 'a', 'a') },
    ])
    expect(r.recusadas.map((x) => x.motivo)).toEqual(['nao-existe', 'nao-existe'])
  })
  it('sem contexto (tela) a ponta-quadro vale sempre', () => {
    const r = aplicarOps(base(), [{ op: 'ligar', conector: comQuadro('k5', { tipo: 'bloco', id: 'a' }, { tipo: 'quadro', id: 'q1' }) }])
    expect(r.recusadas).toEqual([])
  })
  it('com contexto, quadro que fechou e recusado, inclusive na inversa do desfazer', () => {
    const k5 = comQuadro('k5', { tipo: 'bloco', id: 'a' }, { tipo: 'quadro', id: 'q1' })
    const vivo = aplicarOps(base(), [{ op: 'ligar', conector: k5 }], { quadros: new Set(['q1']) })
    expect(vivo.recusadas).toEqual([])
    const desligou = aplicarOps(vivo.doc, [{ op: 'desligar', ids: ['k5'] }], { quadros: new Set(['q1']) })
    // o quadro q1 fechou: o desfazer manda o ligar de volta e ele volta recusado
    const volta = aplicarOps(desligou.doc, desligou.inversas, { quadros: new Set() })
    expect(volta.recusadas.map((x) => x.motivo)).toEqual(['nao-existe'])
    expect(volta.doc.conectores.some((c) => c.id === 'k5')).toBe(false)
  })
})
