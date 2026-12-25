import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { linhaHash, mudancasForaDeDocs, proximaVersao, scriptDoInstalador } from './soltar-versao.mjs'

describe('proximaVersao', () => {
  it('sobe patch, minor e major', () => {
    expect(proximaVersao('0.4.17')).toBe('0.4.18')
    expect(proximaVersao('0.4.17', 'minor')).toBe('0.5.0')
    expect(proximaVersao('0.4.17', 'major')).toBe('1.0.0')
  })
  it('aceita versão explícita só se for maior', () => {
    expect(proximaVersao('0.4.17', '0.4.20')).toBe('0.4.20')
    expect(() => proximaVersao('0.4.17', '0.4.17')).toThrow(/não é maior/)
    expect(() => proximaVersao('0.4.17', '0.3.99')).toThrow(/não é maior/)
    expect(() => proximaVersao('0.4.17', 'qualquer')).toThrow(/passo inválido/)
  })
  it('compara número, não texto (0.4.9 < 0.4.10)', () => {
    expect(proximaVersao('0.4.9', '0.4.10')).toBe('0.4.10')
  })
})

describe('mudancasForaDeDocs', () => {
  it('deixa passar só mudança em docs/', () => {
    const porcelain = ' M docs/ESTADO.md\n?? docs/diario/2026-12.md\n M src/main/index.ts\n?? "nome com espaco.txt"\n'
    expect(mudancasForaDeDocs(porcelain)).toEqual(['src/main/index.ts', 'nome com espaco.txt'])
    expect(mudancasForaDeDocs(' M docs/ESTADO.md\n')).toEqual([])
    expect(mudancasForaDeDocs('')).toEqual([])
  })
})

describe('scriptDoInstalador (D115)', () => {
  const { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  it('sem entregar, o script do npm não chama o preparar-atualizacao', () => {
    expect(scripts[scriptDoInstalador(true)]).toContain('preparar-atualizacao')
    expect(scripts[scriptDoInstalador(false)]).toContain('electron-builder')
    expect(scripts[scriptDoInstalador(false)]).not.toContain('preparar-atualizacao')
  })
})

describe('linhaHash', () => {
  it('usa o formato do SHA256.txt', () => {
    expect(linhaHash('Maozinha Setup 1.0.0.exe', Buffer.from('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad *Maozinha Setup 1.0.0.exe',
    )
  })
})
