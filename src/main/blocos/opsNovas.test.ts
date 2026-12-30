import { describe, expect, it } from 'vitest'
import { SchemaBloco, SchemaOp } from './esquema'
import type { Bloco, DocumentoBlocos } from '../../shared/blocos'
import { conectorPadrao } from '../../shared/blocos/conector'
import { aplicarOps, type Op } from '../../shared/blocos/ops'

const usuario = { de: 'usuario' as const }
const s: Bloco = { id: 's', tipo: 'sticky', texto: 'Ideia', cor: 'rosa', caixa: { x: 1, y: 2, largura: 100, altura: 90 }, z: 3, rev: 4, origem: usuario }
const t: Bloco = { ...s, id: 't' }
const f: Bloco = { id: 'f', tipo: 'frame', titulo: 'F', cor: 'cinza', caixa: s.caixa, z: 0, rev: 0, origem: usuario }
const c = conectorPadrao('c', { tipo: 'bloco', id: 's' }, { tipo: 'bloco', id: 't' })
const doc: DocumentoBlocos = { versao: 1, blocos: [s, t, f], conectores: [c] }
const passa = (op: Op): Op => SchemaOp.parse(op) as Op
const muda = (campos: object): Op => passa({ op: 'atualizar', id: 's', revBase: 4, campos })

describe('campos da Fatia 53', () => {
  it('grupo, trava e ramo nao sobem o rev; etiqueta e caber sobem; tudo volta no desfazer', () => {
    const r = aplicarOps(doc, [muda({ grupo: 'g', travado: true, recolhido: true })])
    expect(r.doc.blocos[0]).toEqual({ ...s, grupo: 'g', travado: true, recolhido: true })
    expect(aplicarOps(r.doc, r.inversas).doc).toEqual(doc)
    const e = aplicarOps(doc, [muda({ etiquetas: ['urgente'], caber: true })])
    expect(e.doc.blocos[0]).toEqual({ ...s, etiquetas: ['urgente'], caber: true, rev: 5 })
    expect(aplicarOps(e.doc, e.inversas).doc.blocos[0]).toEqual({ ...s, rev: 6 })
  })
  it('o frame trava e agrupa, mas nao recolhe nem ganha etiqueta', () => {
    const r = aplicarOps(doc, [passa({ op: 'atualizar', id: 'f', revBase: 0, campos: { travado: true, recolhido: true, etiquetas: ['feito'] } })])
    expect(r.doc.blocos[2]).toEqual({ ...f, travado: true })
  })
})

describe('virar', () => {
  const novo: Bloco = { ...s, tipo: 'forma', forma: 'losango', borda: 'rosa', cor: 'rosa', id: 'outro', caixa: f.caixa, z: 99, rev: 77 }
  it('troca o tipo e guarda id, lugar, camada e setas; o desfazer devolve', () => {
    const r = aplicarOps(doc, [passa({ op: 'virar', id: 's', revBase: 4, bloco: novo })])
    expect(r.doc.blocos[0]).toMatchObject({ id: 's', tipo: 'forma', caixa: s.caixa, z: 3, rev: 5, texto: 'Ideia' })
    expect(r.doc.conectores).toEqual([c])
    expect(aplicarOps(r.doc, r.inversas).doc.blocos[0]).toEqual({ ...s, rev: 6 })
  })
  it('rev velha, frame e bloco que nao existe sao recusados', () => {
    const recusa = (op: Op): string | undefined => aplicarOps(doc, [op]).recusadas[0]?.motivo
    expect(recusa({ op: 'virar', id: 's', revBase: 1, bloco: novo })).toBe('rev-velha')
    expect(recusa({ op: 'virar', id: 'f', revBase: 0, bloco: novo })).toBe('nao-existe')
    expect(recusa({ op: 'virar', id: 'zz', revBase: 0, bloco: novo })).toBe('nao-existe')
  })
})

describe('pontas da seta', () => {
  it('desenho da ponta muda, volta e passa no formato', () => {
    const r = aplicarOps(doc, [passa({ op: 'ajustarConector', id: 'c', campos: { pontaPara: 'losango', setas: 'ambas' } })])
    expect(r.doc.conectores[0]).toMatchObject({ pontaPara: 'losango', setas: 'ambas' })
    expect(aplicarOps(r.doc, r.inversas).doc.conectores[0]).toMatchObject({ pontaPara: 'seta', setas: 'fim' })
  })
  it('curvar ou religar a mao tira a marca do Organizar', () => {
    const presa = aplicarOps(doc, [passa({ op: 'ajeitarSetas', setas: [{ id: 'c', de: { lado: 'direita', em: 0.5 }, para: null, dobra: null, auto: true }] })]).doc
    expect(presa.conectores[0]!.auto).toBe(true)
    expect(aplicarOps(presa, [{ op: 'ajustarConector', id: 'c', campos: { dobra: { ao: 0.5, fora: 9 } } }]).doc.conectores[0]!.auto).toBeUndefined()
    expect(aplicarOps(presa, [{ op: 'religar', id: 'c', para: { tipo: 'bloco', id: 't', lado: 'cima' } }]).doc.conectores[0]!.auto).toBeUndefined()
  })
})

describe('campos da Fatia 55', () => {
  it('esconder aos poucos e contorno passam no formato do disco e do canal; so o contorno sobe o rev', () => {
    const r = aplicarOps(doc, [
      muda({ recolhido: true, soFrente: true, soltos: 2 }),
      passa({ op: 'atualizar', id: 'f', revBase: 0, campos: { bordaTraco: 'cheio', bordaEspessura: 'grossa' } }),
    ])
    expect(r.doc.blocos[0]).toEqual({ ...s, recolhido: true, soFrente: true, soltos: 2 })
    expect(r.doc.blocos[2]).toEqual({ ...f, bordaTraco: 'cheio', bordaEspessura: 'grossa', rev: 1 })
    expect(r.doc.blocos.map((b) => SchemaBloco.parse(b))).toEqual(r.doc.blocos)
    expect(aplicarOps(r.doc, r.inversas).doc.blocos[0]).toEqual(s)
  })
})
