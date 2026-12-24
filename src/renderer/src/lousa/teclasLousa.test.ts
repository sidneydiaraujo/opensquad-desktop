import { describe, expect, it } from 'vitest'
import { acaoDaTecla, teclaDaLousa, type AlvoTecla } from './teclasLousa'

const alvo = (extra: Partial<AlvoTecla> = {}): AlvoTecla => ({
  tag: 'BODY', editavel: false, dentroDeXterm: false, janelaAberta: false, ...extra,
})
const tecla = (key: string, mods: { ctrl?: boolean; meta?: boolean; shift?: boolean; alt?: boolean } = {}) => ({
  key, ctrlKey: !!mods.ctrl, metaKey: !!mods.meta, shiftKey: !!mods.shift, altKey: !!mods.alt,
})

describe('teclaDaLousa', () => {
  it('body e no da lousa sao da lousa', () => {
    expect(teclaDaLousa(alvo())).toBe(true)
    expect(teclaDaLousa(alvo({ tag: 'DIV' }))).toBe(true)
  })
  it('textarea, input, xterm e janela aberta nao sao', () => {
    expect(teclaDaLousa(alvo({ tag: 'TEXTAREA', editavel: true }))).toBe(false)
    expect(teclaDaLousa(alvo({ tag: 'input' }))).toBe(false)
    expect(teclaDaLousa(alvo({ tag: 'TEXTAREA', dentroDeXterm: true }))).toBe(false)
    expect(teclaDaLousa(alvo({ tag: 'DIV', dentroDeXterm: true }))).toBe(false)
    expect(teclaDaLousa(alvo({ janelaAberta: true }))).toBe(false)
    expect(teclaDaLousa(alvo({ tag: 'DIV', editavel: true }))).toBe(false)
  })
})

describe('acaoDaTecla', () => {
  it('desfazer e refazer', () => {
    expect(acaoDaTecla(tecla('z', { ctrl: true }))).toBe('desfazer')
    expect(acaoDaTecla(tecla('y', { ctrl: true }))).toBe('refazer')
    expect(acaoDaTecla(tecla('Z', { ctrl: true, shift: true }))).toBe('refazer')
    expect(acaoDaTecla(tecla('z', { meta: true }))).toBe('desfazer')
  })
  it('apagar com Delete e tambem com Backspace', () => {
    expect(acaoDaTecla(tecla('Delete'))).toBe('apagar')
    expect(acaoDaTecla(tecla('Backspace'))).toBe('apagar')
  })
  it('copiar, colar, duplicar', () => {
    expect(acaoDaTecla(tecla('c', { ctrl: true }))).toBe('copiar')
    expect(acaoDaTecla(tecla('V', { ctrl: true }))).toBe('colar')
    expect(acaoDaTecla(tecla('d', { ctrl: true }))).toBe('duplicar')
  })
  it('V sozinho alterna o modo; v com Ctrl nao e alternar', () => {
    expect(acaoDaTecla(tecla('v'))).toBe('alternarModo')
    expect(acaoDaTecla(tecla('v', { ctrl: true }))).not.toBe('alternarModo')
  })
  it('uma letra por ferramenta, e ? abre a lista de atalhos', () => {
    expect(['n', 't', 's', 'l', 'f'].map((k) => acaoDaTecla(tecla(k)))).toEqual(['armarSticky', 'armarTexto', 'armarForma', 'armarSeta', 'armarFrame'])
    expect(acaoDaTecla(tecla('?', { shift: true }))).toBe('ajuda')
    expect(acaoDaTecla(tecla('N', { shift: true }))).toBeNull()
  })
  it('agrupar, travar, visual, negrito, escolher tudo e procurar', () => {
    expect(acaoDaTecla(tecla('g', { ctrl: true }))).toBe('agrupar')
    expect(acaoDaTecla(tecla('G', { ctrl: true, shift: true }))).toBe('desagrupar')
    expect(acaoDaTecla(tecla('L', { ctrl: true, shift: true }))).toBe('travar')
    expect(acaoDaTecla(tecla('c', { ctrl: true, alt: true }))).toBe('copiarVisual')
    expect(acaoDaTecla(tecla('v', { ctrl: true, alt: true }))).toBe('colarVisual')
    expect(['a', 'b', 'f'].map((k) => acaoDaTecla(tecla(k, { ctrl: true })))).toEqual(['escolherTudo', 'negrito', 'procurar'])
  })
  it('Alt, Shift fora do Ctrl+Shift+Z e tecla qualquer sao null', () => {
    expect(acaoDaTecla(tecla('z', { ctrl: true, alt: true }))).toBeNull()
    expect(acaoDaTecla(tecla('c', { ctrl: true, shift: true }))).toBeNull()
    expect(acaoDaTecla(tecla('V', { shift: true }))).toBeNull()
    expect(acaoDaTecla(tecla('a'))).toBeNull()
    expect(acaoDaTecla(tecla('k', { ctrl: true }))).toBeNull()
  })
})
