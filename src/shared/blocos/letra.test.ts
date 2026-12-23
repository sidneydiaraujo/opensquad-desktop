import { describe, expect, it } from 'vitest'
import { documentoVazio, type Bloco } from '../blocos'
import { camposDaLetra, letraDoBloco, negritoDoBloco, proximaLetra } from './letra'
import { aplicarOps } from './ops'

const base = { id: 'a', caixa: { x: 0, y: 0, largura: 100, altura: 100 }, z: 0, rev: 0, origem: { de: 'usuario' as const } }
const sticky: Bloco = { ...base, tipo: 'sticky', texto: 'oi', cor: 'amarelo' }
const titulo: Bloco = { ...base, tipo: 'texto', texto: 'oi', tamanho: 'titulo' }
const mudar = (b: Bloco, campos: object) => aplicarOps({ ...documentoVazio(), blocos: [b] }, [{ op: 'atualizar', id: 'a', revBase: b.rev, campos }])

describe('letra do bloco', () => {
  it('sem escala, a letra de antes; com ela, o tamanho pedido', () => {
    expect([letraDoBloco(sticky), letraDoBloco(titulo)]).toEqual([14, 28])
    for (const px of [10, 24, 96]) expect(letraDoBloco(mudar(sticky, camposDaLetra(sticky, px)).doc.blocos[0]!)).toBe(px)
  })
  it('titulo encolhido alem da metade troca a base e continua negrito', () => {
    const b = mudar(titulo, camposDaLetra(titulo, 10)).doc.blocos[0]!
    expect(letraDoBloco(b)).toBe(10)
    expect(negritoDoBloco(b)).toBe(true)
  })
  it('os degraus partem de qualquer tamanho e param nas pontas', () => {
    expect([proximaLetra(14, 1), proximaLetra(15, 1), proximaLetra(15, -1), proximaLetra(96, 1), proximaLetra(10, -1)]).toEqual([16, 16, 14, 96, 10])
  })
  it('letra, negrito e sem fundo desfazem', () => {
    const forma: Bloco = { ...base, tipo: 'forma', forma: 'estrela', texto: '', cor: 'azul', borda: 'azul' }
    const r = mudar(forma, { escala: 2, negrito: true, vazada: true })
    expect(r.doc.blocos[0]).toMatchObject({ escala: 2, negrito: true, vazada: true })
    const volta = aplicarOps(r.doc, r.inversas).doc.blocos[0]!
    expect([letraDoBloco(volta), negritoDoBloco(volta), (volta as { vazada?: boolean }).vazada]).toEqual([14, false, false])
  })
})
