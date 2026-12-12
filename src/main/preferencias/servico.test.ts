import { describe, expect, it, vi } from 'vitest'
import { LIMITE_VALOR_PREFERENCIA } from '../../shared/preferencias'
import { ServicoPreferencias, type Arquivo, type Relogio } from './servico'

/** Arquivo em memoria; `falhar` faz a proxima escrita lancar. */
function arquivoFalso(inicial: string | null = null) {
  const a = { texto: inicial, escritas: 0, falhar: false }
  const arquivo: Arquivo = {
    ler: () => a.texto,
    gravar: (t) => {
      if (a.falhar) throw new Error('disco cheio')
      a.texto = t
      a.escritas++
    },
  }
  return { a, arquivo }
}

/** Relogio que so anda quando o teste manda. */
function relogioFalso() {
  const fila = new Map<number, () => void>()
  let n = 0
  const relogio: Relogio = {
    agendar: (fn) => {
      fila.set(++n, fn)
      return n
    },
    cancelar: (id) => void fila.delete(id as number),
  }
  const andar = (): void => {
    for (const [id, fn] of [...fila]) {
      fila.delete(id)
      fn()
    }
  }
  return { relogio, andar, esperando: () => fila.size }
}

describe('ServicoPreferencias (Fatia 46)', () => {
  it('sem arquivo: nao existe e nada guardado; arquivo estragado existe mas vale tudo no padrao', () => {
    expect(new ServicoPreferencias(arquivoFalso(null).arquivo).tudo()).toEqual({ existe: false, valores: {} })
    expect(new ServicoPreferencias(arquivoFalso('{nao e json').arquivo).tudo()).toEqual({ existe: true, valores: {} })
  })

  it('valor ruim cai no padrao so no proprio campo', () => {
    const texto = JSON.stringify({
      'lousa.tema': 'escuro',
      'lousa.destaque': 7,
      'chave.inventada': 'x',
      'lousa.fontes': 'y'.repeat(LIMITE_VALOR_PREFERENCIA + 1),
    })
    expect(new ServicoPreferencias(arquivoFalso(texto).arquivo).tudo().valores).toEqual({ 'lousa.tema': 'escuro' })
  })

  it('gravar muda na memoria na hora, escreve uma vez so e responde quando o disco tem o valor', async () => {
    const { a, arquivo } = arquivoFalso()
    const { relogio, andar } = relogioFalso()
    const s = new ServicoPreferencias(arquivo, relogio)
    const fim = vi.fn()
    const p1 = s.gravar('lousa.contexto', '{"mostrar":"sempre"}').then(fim)
    const p2 = s.gravar('lousa.tema', 'escuro')
    expect(s.tudo().valores).toEqual({ 'lousa.contexto': '{"mostrar":"sempre"}', 'lousa.tema': 'escuro' })
    expect(s.temPendencia()).toBe(true)
    expect(a.escritas).toBe(0)
    await Promise.resolve()
    expect(fim).not.toHaveBeenCalled()
    andar()
    await Promise.all([p1, p2])
    expect(a.escritas).toBe(1)
    expect(s.temPendencia()).toBe(false)
    expect(JSON.parse(a.texto!)).toEqual({ 'lousa.contexto': '{"mostrar":"sempre"}', 'lousa.tema': 'escuro' })
  })

  it('despejar escreve na hora o que esta esperando e cancela o relogio; sem pendencia nao escreve', async () => {
    const { a, arquivo } = arquivoFalso()
    const { relogio, esperando } = relogioFalso()
    const s = new ServicoPreferencias(arquivo, relogio)
    await s.despejar()
    expect(a.escritas).toBe(0)
    void s.gravar('lousa.gaveta', 'pastas')
    expect(esperando()).toBe(1)
    await s.despejar()
    expect(a.escritas).toBe(1)
    expect(esperando()).toBe(0)
    expect(JSON.parse(a.texto!)).toEqual({ 'lousa.gaveta': 'pastas' })
  })

  it('escrita que falha rejeita para quem esperava, e a proxima mudanca tenta de novo', async () => {
    const { a, arquivo } = arquivoFalso()
    const s = new ServicoPreferencias(arquivo, relogioFalso().relogio)
    a.falhar = true
    const p = s.gravar('lousa.tema', 'escuro')
    await expect(s.despejar()).rejects.toThrow('disco cheio')
    await expect(p).rejects.toThrow('disco cheio')
    a.falhar = false
    void s.gravar('lousa.destaque', 'roxo')
    await s.despejar()
    expect(JSON.parse(a.texto!)).toEqual({ 'lousa.tema': 'escuro', 'lousa.destaque': 'roxo' })
  })

  it('migrar so preenche o que falta, grava na hora e o arquivo passa a existir', () => {
    const { a, arquivo } = arquivoFalso()
    const s = new ServicoPreferencias(arquivo)
    s.migrar({ 'lousa.contexto': '{"mostrar":"nunca"}', 'chave.inventada': 'x', 'lousa.tema': 3 })
    expect(a.escritas).toBe(1)
    expect(s.tudo()).toEqual({ existe: true, valores: { 'lousa.contexto': '{"mostrar":"nunca"}' } })
    s.migrar({ 'lousa.contexto': '{"mostrar":"sempre"}', 'lousa.gaveta': 'pastas' })
    expect(s.tudo().valores).toEqual({ 'lousa.contexto': '{"mostrar":"nunca"}', 'lousa.gaveta': 'pastas' })
  })
})
