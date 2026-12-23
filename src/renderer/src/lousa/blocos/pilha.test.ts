import { describe, expect, it } from 'vitest'
import { documentoVazio, type Bloco, type DocumentoBlocos } from '../../../../shared/blocos'
import { aplicarOps, type Op } from '../../../../shared/blocos/ops'
import {
  aposDesfazer,
  aposRefazer,
  MAX_PASSOS,
  paraDesfazer,
  paraRefazer,
  PILHA_VAZIA,
  registrar,
  type Pilha,
} from './pilha'

const sticky = (id: string, x = 0): Bloco => ({
  id, tipo: 'sticky', caixa: { x, y: 0, largura: 100, altura: 80 }, z: 0, rev: 0, origem: { de: 'usuario' },
  texto: 'oi', cor: 'amarelo',
})
const doc3 = (): DocumentoBlocos => ({ versao: 1, blocos: [sticky('a'), sticky('b', 200), sticky('c', 400)], conectores: [] })

/** O que a tela faz: manda ao "main" (aplicarOps) e registra com as inversas da resposta. */
function fazer(d: DocumentoBlocos, p: Pilha, ops: Op[], quando: number | [number, string]) {
  const [agora, chave] = typeof quando === 'number' ? [quando, undefined] : quando
  const r = aplicarOps(d, ops)
  return { doc: r.doc, pilha: registrar(p, { fazer: ops, desfazer: r.inversas, chave }, agora) }
}
function desfazer(d: DocumentoBlocos, p: Pilha) {
  const t = paraDesfazer(p)!
  const r = aplicarOps(d, t.passo.desfazer)
  return { doc: r.doc, pilha: aposDesfazer(t.pilha, t.passo, r.inversas), recusadas: r.recusadas }
}
function refazer(d: DocumentoBlocos, p: Pilha) {
  const t = paraRefazer(p)!
  const r = aplicarOps(d, t.passo.fazer)
  return { doc: r.doc, pilha: aposRefazer(t.pilha, t.passo, r.inversas) }
}
const semRev = (d: DocumentoBlocos) => d.blocos.map((b) => ({ ...b, rev: 0 }))
const cor = (d: DocumentoBlocos, id: string) => (d.blocos.find((b) => b.id === id) as { cor?: string }).cor

describe('pilha', () => {
  it('101 passos guardam 100 (sai o mais velho)', () => {
    let p = PILHA_VAZIA
    for (let i = 0; i < 101; i++) p = registrar(p, { fazer: [], desfazer: [{ op: 'remover', ids: [`n${i}`] }] }, i * 5000)
    expect(p.feitos).toHaveLength(MAX_PASSOS)
    expect(p.feitos[0]?.desfazer).toEqual([{ op: 'remover', ids: ['n1'] }])
  })

  it('passo sem inversas nao entra; registrar limpa os desfeitos', () => {
    expect(registrar(PILHA_VAZIA, { fazer: [], desfazer: [] }, 0)).toBe(PILHA_VAZIA)
    const cheio: Pilha = { feitos: [], desfeitos: [{ fazer: [], desfazer: [] }] }
    expect(registrar(cheio, { fazer: [], desfazer: [{ op: 'remover', ids: ['x'] }] }, 0).desfeitos).toEqual([])
  })

  it('pilha vazia: nada para desfazer nem refazer', () => {
    expect(paraDesfazer(PILHA_VAZIA)).toBeNull()
    expect(paraRefazer(PILHA_VAZIA)).toBeNull()
  })

  it('desfazer, refazer, desfazer volta ao mesmo documento', () => {
    const original = doc3()
    let s = fazer(original, PILHA_VAZIA, [{ op: 'atualizar', id: 'a', revBase: 0, campos: { cor: 'rosa' } }], 0)
    s = fazer(s.doc, s.pilha, [{ op: 'mover', caixas: [{ id: 'b', caixa: { x: 9, y: 9, largura: 100, altura: 80 } }] }], 5000)
    s = fazer(s.doc, s.pilha, [{ op: 'remover', ids: ['c'] }], 10000)
    const depois = s.doc
    let d = desfazer(s.doc, s.pilha)
    d = desfazer(d.doc, d.pilha)
    d = desfazer(d.doc, d.pilha)
    expect(semRev(d.doc)).toEqual(semRev(original))
    expect(paraDesfazer(d.pilha)).toBeNull()
    let r = refazer(d.doc, d.pilha)
    r = refazer(r.doc, r.pilha)
    r = refazer(r.doc, r.pilha)
    expect(semRev(r.doc)).toEqual(semRev(depois))
    const de = desfazer(r.doc, r.pilha)
    expect(de.recusadas).toEqual([])
    expect(de.doc.blocos.map((b) => b.id).sort()).toEqual(['a', 'b', 'c'])
  })

  it('3 salvamentos seguidos do mesmo texto viram 1 passo, e ele volta ao texto de antes', () => {
    const chave = 'texto:a'
    let s = fazer(doc3(), PILHA_VAZIA, [{ op: 'atualizar', id: 'a', revBase: 0, campos: { texto: 'o' } }], [0, chave])
    s = fazer(s.doc, s.pilha, [{ op: 'atualizar', id: 'a', revBase: 1, campos: { texto: 'ol' } }], [800, chave])
    s = fazer(s.doc, s.pilha, [{ op: 'atualizar', id: 'a', revBase: 2, campos: { texto: 'ola' } }], [1600, chave])
    expect(s.pilha.feitos).toHaveLength(1)
    const d = desfazer(s.doc, s.pilha)
    expect(d.recusadas).toEqual([])
    expect(d.doc.blocos[0]).toMatchObject({ texto: 'oi' })
    expect(refazer(d.doc, d.pilha).doc.blocos[0]).toMatchObject({ texto: 'ola' })
  })

  it('mesma chave depois de 2 s, ou chave diferente, nao junta', () => {
    let s = fazer(doc3(), PILHA_VAZIA, [{ op: 'atualizar', id: 'a', revBase: 0, campos: { texto: 'x' } }], [0, 'texto:a'])
    s = fazer(s.doc, s.pilha, [{ op: 'atualizar', id: 'a', revBase: 1, campos: { texto: 'y' } }], [2500, 'texto:a'])
    s = fazer(s.doc, s.pilha, [{ op: 'atualizar', id: 'b', revBase: 0, campos: { texto: 'z' } }], [2600, 'texto:b'])
    expect(s.pilha.feitos).toHaveLength(3)
  })

  it('passo com rev velho (outro mexeu depois) e recusado e o resto do passo vale', () => {
    let s = fazer(doc3(), PILHA_VAZIA, [
      { op: 'atualizar', id: 'a', revBase: 0, campos: { cor: 'rosa' } },
      { op: 'atualizar', id: 'b', revBase: 0, campos: { cor: 'verde' } },
    ], 0)
    // outra mao muda o bloco a (fora da pilha)
    s = { ...s, doc: aplicarOps(s.doc, [{ op: 'atualizar', id: 'a', revBase: 1, campos: { cor: 'azul' } }]).doc }
    const d = desfazer(s.doc, s.pilha)
    expect(d.recusadas.map((x) => x.motivo)).toEqual(['rev-velha'])
    expect(cor(d.doc, 'a')).toBe('azul')
    expect(cor(d.doc, 'b')).toBe('amarelo')
    // so o que voltou de verdade pode ser refeito
    expect(d.pilha.desfeitos[0]?.fazer).toHaveLength(1)
  })
})

describe('trocas seguidas no mesmo bloco (Fatia 52)', () => {
  const bloco: Bloco = { id: 'a', tipo: 'sticky', texto: '', cor: 'amarelo', z: 0, rev: 0, origem: { de: 'usuario' }, caixa: { x: 0, y: 0, largura: 100, altura: 100 } }
  const montar = () => {
    let doc: DocumentoBlocos = { ...documentoVazio(), blocos: [bloco] }
    let p = PILHA_VAZIA
    const aplicar = (ops: Op[]) => {
      const r = aplicarOps(doc, ops)
      doc = r.doc
      return r
    }
    const rev = () => doc.blocos[0]!.rev
    return {
      cor: () => (doc.blocos[0] as { cor: string }).cor,
      texto: () => (doc.blocos[0] as { texto: string }).texto,
      mudar: (campos: object, registra = true, chave?: string) => {
        const ops: Op[] = [{ op: 'atualizar', id: 'a', revBase: rev(), campos }]
        const r = aplicar(ops)
        if (registra) p = registrar(p, { fazer: ops, desfazer: r.inversas, chave }, 1000)
      },
      desfazer: () => {
        const t = paraDesfazer(p)!
        const r = aplicar(t.passo.desfazer)
        p = aposDesfazer(t.pilha, t.passo, r.inversas)
        return r.recusadas.length
      },
      refazer: () => {
        const t = paraRefazer(p)!
        const r = aplicar(t.passo.fazer)
        p = aposRefazer(t.pilha, t.passo, r.inversas)
        return r.recusadas.length
      },
    }
  }

  it('cada Ctrl+Z volta uma, e o refazer anda de novo, quantas vezes quiser', () => {
    const l = montar()
    for (const cor of ['rosa', 'azul', 'verde']) l.mudar({ cor })
    for (let vez = 0; vez < 2; vez++) {
      const ida: string[] = []
      for (let i = 0; i < 3; i++) {
        expect(l.desfazer()).toBe(0)
        ida.push(l.cor())
      }
      expect(ida).toEqual(['azul', 'rosa', 'amarelo'])
      const volta: string[] = []
      for (let i = 0; i < 3; i++) {
        expect(l.refazer()).toBe(0)
        volta.push(l.cor())
      }
      expect(volta).toEqual(['rosa', 'azul', 'verde'])
    }
  })

  it('texto digitado em varios salvamentos no meio tambem', () => {
    const l = montar()
    l.mudar({ cor: 'rosa' })
    l.mudar({ texto: 'o' }, true, 'texto:a')
    l.mudar({ texto: 'oi' }, true, 'texto:a')
    expect([l.desfazer(), l.texto(), l.desfazer(), l.cor()]).toEqual([0, '', 0, 'amarelo'])
    expect([l.refazer(), l.cor(), l.refazer(), l.texto()]).toEqual([0, 'rosa', 0, 'oi'])
  })

  it('se outra mao mexeu no meio, o desfazer continua recusado', () => {
    const l = montar()
    l.mudar({ cor: 'rosa' })
    l.mudar({ texto: 'do agente' }, false)
    expect(l.desfazer()).toBe(1)
    expect(l.texto()).toBe('do agente')
  })
})
