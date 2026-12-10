import { describe, expect, it } from 'vitest'
import {
  avisoDoCorpo,
  cabeNaArea,
  chaveDeEnvio,
  decidirVista,
  mesmoRetangulo,
  retanguloArredondado,
  retanguloDe,
  seCobrem,
  zoomParaEnvio,
  type Retangulo,
} from './regrasSite'

const r = (x: number, y: number, largura: number, altura: number): Retangulo => ({ x, y, largura, altura })
const AREA = r(0, 0, 1200, 800)
const CORPO = r(200, 150, 600, 400)
const base = { corpo: CORPO, area: AREA, flutuantes: [] as Retangulo[], zoom: 1, sobreposto: false }

describe('retanguloArredondado e mesmoRetangulo', () => {
  it('arredonda para inteiros e nunca deixa largura ou altura zerada', () => {
    expect(retanguloArredondado(r(10.4, 20.6, 300.5, 0.2))).toEqual(r(10, 21, 301, 1))
  })
  it('compara os quatro numeros; nulo so e igual a nulo', () => {
    expect(mesmoRetangulo(r(1, 2, 3, 4), r(1, 2, 3, 4))).toBe(true)
    expect(mesmoRetangulo(r(1, 2, 3, 4), r(1, 2, 3, 5))).toBe(false)
    expect(mesmoRetangulo(null, null)).toBe(true)
    expect(mesmoRetangulo(null, r(1, 2, 3, 4))).toBe(false)
  })
  it('retanguloDe le o DOMRect', () => {
    expect(retanguloDe({ left: 5, top: 6, width: 7, height: 8 })).toEqual(r(5, 6, 7, 8))
  })
})

describe('seCobrem e cabeNaArea', () => {
  it('encostar so na borda nao cobre; entrar um pixel cobre', () => {
    expect(seCobrem(r(0, 0, 10, 10), r(10, 0, 10, 10))).toBe(false)
    expect(seCobrem(r(0, 0, 10, 10), r(9, 0, 10, 10))).toBe(true)
  })
  it('o corpo cabe inteiro, com 1 px de folga; passar mais disso nao cabe', () => {
    expect(cabeNaArea(r(0, 0, 1200, 800), AREA)).toBe(true)
    expect(cabeNaArea(r(-1, 0, 1201, 800), AREA)).toBe(true)
    expect(cabeNaArea(r(-2, 0, 600, 400), AREA)).toBe(false)
    expect(cabeNaArea(r(700, 500, 600, 400), AREA)).toBe(false)
  })
})

describe('decidirVista', () => {
  it('sem nada atrapalhando, mostra o corpo arredondado', () => {
    expect(decidirVista({ ...base, corpo: r(200.4, 150.6, 600.2, 400.4) })).toEqual({ mostrar: true, retangulo: r(200, 151, 600, 400) })
  })
  it('menu ou janela aberta esconde (e nao diz nada: o motivo e so "sobreposto")', () => {
    const d = decidirVista({ ...base, sobreposto: true })
    expect(d).toEqual({ mostrar: false, motivo: 'sobreposto' })
    expect(avisoDoCorpo('sobreposto')).toBeNull()
  })
  it('zoom abaixo de 0,5 esconde; em 0,5 ainda mostra', () => {
    expect(decidirVista({ ...base, zoom: 0.49 })).toEqual({ mostrar: false, motivo: 'zoom' })
    expect(decidirVista({ ...base, zoom: 0.5 }).mostrar).toBe(true)
  })
  it('corpo que sai da area esconde', () => {
    expect(decidirVista({ ...base, corpo: r(800, 600, 600, 400) })).toEqual({ mostrar: false, motivo: 'fora-da-area' })
  })
  it('corpo que encosta num flutuante (topo, gaveta, minimapa...) esconde; um flutuante longe nao', () => {
    expect(decidirVista({ ...base, flutuantes: [r(700, 500, 200, 200)] })).toEqual({ mostrar: false, motivo: 'encosta' })
    expect(decidirVista({ ...base, flutuantes: [r(900, 0, 200, 100)] }).mostrar).toBe(true)
  })
  it('corpo sem tamanho (ainda nao medido) nao mostra', () => {
    expect(decidirVista({ ...base, corpo: r(10, 10, 0, 100) })).toEqual({ mostrar: false, motivo: 'sem-corpo' })
  })
  it('a sobreposicao vence os outros motivos', () => {
    expect(decidirVista({ ...base, zoom: 0.2, sobreposto: true })).toEqual({ mostrar: false, motivo: 'sobreposto' })
  })
})

describe('avisoDoCorpo', () => {
  it('diz o que fazer em cada caso', () => {
    expect(avisoDoCorpo('zoom')).toBe('Aproxime para usar')
    expect(avisoDoCorpo('fora-da-area')).toBe('Arraste o quadro para a área livre')
    expect(avisoDoCorpo('encosta')).toBe('Arraste o quadro para a área livre')
    expect(avisoDoCorpo('sem-corpo')).toBeNull()
  })
})

describe('chaveDeEnvio e zoomParaEnvio', () => {
  it('o mesmo retangulo e zoom da a mesma chave; ruido de ponto flutuante nao muda', () => {
    expect(chaveDeEnvio(r(1, 2, 3, 4), 0.8)).toBe(chaveDeEnvio(r(1, 2, 3, 4), 0.8000001))
    expect(chaveDeEnvio(r(1, 2, 3, 4), 0.8)).not.toBe(chaveDeEnvio(r(1, 2, 3, 5), 0.8))
    expect(zoomParaEnvio(1.23456)).toBe(1.235)
  })
})
