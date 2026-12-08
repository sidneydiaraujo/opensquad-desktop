import { describe, expect, it } from 'vitest'
import { cliqueEntraNaEdicao, FOLGA_CLIQUE, reacaoDaEdicao } from './cliqueEdita'

describe('cliqueEntraNaEdicao', () => {
  const p = { x: 100, y: 100 }

  it('bloco ja selecionado + clique parado: entra na edicao', () => {
    expect(cliqueEntraNaEdicao(true, p, { x: 101, y: 102 })).toBe(true)
  })

  it('primeiro clique (bloco ainda nao selecionado) so seleciona', () => {
    expect(cliqueEntraNaEdicao(false, p, p)).toBe(false)
  })

  it('arrastar o bloco selecionado nao abre o campo', () => {
    expect(cliqueEntraNaEdicao(true, p, { x: 100 + FOLGA_CLIQUE + 1, y: 100 })).toBe(false)
  })

  it('click sem apertar antes (vindo de outro lugar) nao edita', () => {
    expect(cliqueEntraNaEdicao(true, null, p)).toBe(false)
  })
})

describe('reacaoDaEdicao', () => {
  const sel = { selecionado: true, arrastando: false }
  const solto = { selecionado: false, arrastando: false }
  const puxando = { selecionado: true, arrastando: true }

  it('editando e perdeu a selecao: fecha e guarda', () => {
    expect(reacaoDaEdicao(sel, solto, true)).toBe('parar')
  })

  it('editando e terminou de arrastar pela moldura: o foco volta ao campo', () => {
    expect(reacaoDaEdicao(puxando, sel, true)).toBe('focar')
  })

  it('bloco que nasce escrevendo sem selecao nao fecha (so a mudanca conta)', () => {
    expect(reacaoDaEdicao(solto, solto, true)).toBeNull()
  })

  it('fora da edicao nada acontece', () => {
    expect(reacaoDaEdicao(sel, solto, false)).toBeNull()
    expect(reacaoDaEdicao(puxando, sel, false)).toBeNull()
  })
})
