import { describe, expect, it } from 'vitest'
import { aplicarOps } from '../../../../shared/blocos/ops'
import { ocultos } from '../../../../shared/blocos/ramos'
import { camposDaPonta, pontaDaSeta } from '../blocos/opcoesConector'
import { maiorQueCabe } from './caber'
import { oQueColar } from './colagem'
import { documento, forma, frame, seta } from './deTeste'
import { naFila } from './escrita'
import { jeitoDoTexto } from './jeito'
import { semArrumacao, vaoJunto } from './juntos'
import { focoNumBotao } from './useTeclasEsquema'
import { camposDaDupla, camposInvertidos, opsLigar, setaRepetida } from './ligar'

const ponta = (id: string) => ({ tipo: 'bloco' as const, id })

describe('seta repetida', () => {
  it('a mesma direcao e "igual"; ao contrario e "contraria"; sem seta, nada', () => {
    const s = [seta('s', 'a', 'b')]
    expect(setaRepetida(s, ponta('a'), ponta('b'))?.como).toBe('igual')
    expect(setaRepetida(s, ponta('b'), ponta('a'))?.como).toBe('contraria')
    expect(setaRepetida(s, ponta('a'), ponta('c'))).toBeNull()
  })
  it('conta para onde a seta aponta, nao de onde ela foi puxada', () => {
    const s = [seta('s', 'a', 'b', { setas: 'inicio' })]
    expect(setaRepetida(s, ponta('b'), ponta('a'))?.como).toBe('igual')
    expect(setaRepetida(s, ponta('a'), ponta('b'))?.como).toBe('contraria')
  })
  it('a dupla vale para os dois lados', () => {
    const s = [seta('s', 'a', 'b', { setas: 'ambas' })]
    expect(setaRepetida(s, ponta('b'), ponta('a'))?.como).toBe('igual')
  })
  it('com uma contraria e uma igual, a igual ganha', () => {
    const s = [seta('x', 'b', 'a'), seta('y', 'a', 'b')]
    expect(setaRepetida(s, ponta('a'), ponta('b'))).toMatchObject({ como: 'igual', seta: { id: 'y' } })
  })
  it('virar dupla repete o desenho da ponta que ja existe', () => {
    expect(camposDaDupla(seta('s', 'a', 'b', { pontaPara: 'losango' }))).toEqual({ setas: 'ambas', pontaDe: 'losango' })
    expect(camposDaDupla(seta('s', 'a', 'b', { setas: 'inicio', pontaDe: 'aberta' }))).toEqual({ setas: 'ambas', pontaPara: 'aberta' })
  })
  it('ligar um bloco de fora num ramo recolhido abre o ramo: o bloco nao some', () => {
    const doc = documento([forma('a', 0, 0, { recolhido: true }), forma('b', 300, 0), forma('c', 0, 300)], [seta('s', 'a', 'b')])
    const depois = aplicarOps(doc, opsLigar(doc, seta('n', 'a', 'c'))).doc
    expect([...ocultos(depois)]).toEqual([])
    const solto = documento([forma('a', 0, 0), forma('b', 300, 0)])
    expect(opsLigar(solto, seta('n', 'a', 'b'))).toHaveLength(1)
  })
})

describe('pontas', () => {
  it('cada lado muda sem mexer no outro', () => {
    const c = seta('s', 'a', 'b')
    expect([pontaDaSeta(c, 'de'), pontaDaSeta(c, 'para')]).toEqual(['nenhuma', 'seta'])
    expect(camposDaPonta(c, 'de', 'bola')).toEqual({ setas: 'ambas', pontaDe: 'bola' })
    expect(camposDaPonta(c, 'para', 'nenhuma')).toEqual({ setas: 'nenhuma' })
  })
  it('inverter troca os lados e os desenhos; sem ponta nao ha o que inverter', () => {
    expect(camposInvertidos(seta('s', 'a', 'b', { pontaPara: 'traco' }))).toMatchObject({ setas: 'inicio', pontaDe: 'traco' })
    expect(camposInvertidos(seta('s', 'a', 'b', { setas: 'nenhuma' }))).toBeNull()
  })
})

describe('quem anda junto', () => {
  const doc = documento(
    [frame('f', 0, 0, 600, 400), forma('a', 20, 20, { grupo: 'g' }), forma('b', 300, 20, { travado: true }), forma('c', 900, 0, { grupo: 'g', recolhido: true }), forma('d', 1200, 0)],
    [seta('s', 'c', 'd')],
  )
  it('frame leva o de dentro, que leva o grupo, que leva o ramo guardado; travado fica', () => {
    expect(vaoJunto(doc, 'f', null).sort()).toEqual(['a', 'c', 'd'])
  })
  it('grupo aberto: cada um anda sozinho', () => {
    expect(vaoJunto(doc, 'a', 'g')).toEqual([])
    expect(vaoJunto(doc, 'a', null).sort()).toEqual(['c', 'd'])
  })
  it('o clone sai sem etiqueta, grupo, trava nem ramo recolhido', () => {
    const c = semArrumacao(forma('a', 0, 0, { grupo: 'g', travado: true, recolhido: true, etiquetas: ['feito'] }))
    expect(Object.keys(c)).not.toEqual(expect.arrayContaining(['grupo']))
    expect('travado' in c || 'recolhido' in c || 'etiquetas' in c).toBe(false)
  })
})

describe('Ctrl+V na lousa', () => {
  it('vale o que foi copiado por ultimo', () => {
    expect(oQueColar('a\nb', null)).toBe('lista')
    expect(oQueColar('uma linha', null)).toBeNull()
    expect(oQueColar('a\nb', 'a\nb')).toBe('blocos')
    expect(oQueColar('a\nb', 'outro')).toBe('lista')
    expect(oQueColar('uma linha', 'outro')).toBe('blocos')
  })
})

describe('Tab e Enter com o foco num botao', () => {
  const em = (...classes: string[]) => ({ closest: (s: string) => (classes.some((c) => s.split(', ').includes(c)) ? {} : null) }) as unknown as Element
  it('sao do botao, menos na barra do bloco usada com o mouse', () => {
    expect(focoNumBotao(null, true)).toBe(false)
    expect(focoNumBotao(em('button'), true)).toBe(true)
    expect(focoNumBotao(em('button', '.barra-selecao'), false)).toBe(true)
    expect(focoNumBotao(em('button', '.barra-selecao'), true)).toBe(false)
    expect(focoNumBotao(em('button', '.barra-selecao', '.barra-menu'), true)).toBe(true)
  })
})

describe('detalhes', () => {
  it('a maior letra que cabe, ate a escolhida e nunca abaixo de 8', () => {
    expect(maiorQueCabe(40, (px) => px <= 17)).toBe(17)
    expect(maiorQueCabe(14, () => true)).toBe(14)
    expect(maiorQueCabe(14, () => false)).toBe(8)
  })
  it('letras digitadas antes de o campo abrir ficam na fila; Enter e Tab nao viram outro bloco', () => {
    const t = (key: string, ctrlKey = false) => ({ key, ctrlKey, altKey: false, metaKey: false })
    expect(naFila('a', t('b'))).toBe('ab')
    expect(naFila('ab', t('Backspace'))).toBe('a')
    expect(naFila('ab', t('Tab'))).toBe('ab')
    expect(naFila('ab', t('z', true))).toBeNull()
    expect(naFila('ab', t('Escape'))).toBeNull()
  })
  it('jeito estragado vale o padrao', () => {
    expect(jeitoDoTexto(null)).toEqual({ direcao: 'direita', manter: false })
    expect(jeitoDoTexto('{{')).toEqual({ direcao: 'direita', manter: false })
    expect(jeitoDoTexto('null')).toEqual({ direcao: 'direita', manter: false })
    expect(jeitoDoTexto('{"direcao":"mapa","manter":true}')).toEqual({ direcao: 'mapa', manter: true })
    expect(jeitoDoTexto('{"direcao":"torto","manter":1}')).toEqual({ direcao: 'direita', manter: false })
  })
})
