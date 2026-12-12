import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApiPreferencias } from '../../../shared/ipcPreferencias'
import {
  aoMudarSalvamento,
  carregarPreferencias,
  estadoDoSalvamento,
  gravarPreferencia,
  lerPreferencia,
  lojaDePreferencias,
  salvarAgora,
  usarPreferenciasDeTeste,
} from './loja'

/** O main de mentira: guarda o que recebe e so responde o `gravar` quando o teste manda. */
function mainFalso(inicial: { existe: boolean; valores: Record<string, string> }) {
  const f = {
    migradas: [] as unknown[],
    gravadas: [] as Array<[string, string]>,
    salvou: 0,
    soltar: [] as Array<() => void>,
    falhar: false,
  }
  const api: ApiPreferencias = {
    ler: () => Promise.resolve(inicial),
    migrar: (v) => {
      f.migradas.push(v)
      return Promise.resolve()
    },
    gravar: (chave, valor) => {
      f.gravadas.push([chave, valor])
      return new Promise<void>((ok, nao) => f.soltar.push(() => (f.falhar ? nao(new Error('x')) : ok())))
    },
    salvar: () => {
      f.salvou++
      return f.falhar ? Promise.reject(new Error('x')) : Promise.resolve()
    },
  }
  return { f, api }
}

const antigo = (dados: Record<string, string>): void => {
  vi.stubGlobal('localStorage', { getItem: (k: string) => dados[k] ?? null })
}

beforeEach(() => {
  vi.unstubAllGlobals()
  usarPreferenciasDeTeste()
})

describe('loja das preferencias da tela (Fatia 46)', () => {
  it('depois de carregar, ler responde na hora com o que o main tinha; chave fora da lista e nula', async () => {
    const { api } = mainFalso({ existe: true, valores: { 'lousa.contexto': '{"mostrar":"sempre"}', 'lousa.fontes': 'ruim', fora: 'x' } })
    await carregarPreferencias(api)
    expect(lerPreferencia('lousa.contexto')).toBe('{"mostrar":"sempre"}')
    expect(lerPreferencia('fora')).toBeNull()
    expect(lerPreferencia('lousa.tema')).toBeNull()
  })

  it('primeira abertura (arquivo nao existe): leva o localStorage antigo para o main e ja passa a valer', async () => {
    antigo({ 'lousa.contexto': '{"mostrar":"sempre"}', 'lousa.tema': 'escuro', outra: 'lixo' })
    const { f, api } = mainFalso({ existe: false, valores: {} })
    await carregarPreferencias(api)
    expect(f.migradas).toEqual([{ 'lousa.contexto': '{"mostrar":"sempre"}', 'lousa.tema': 'escuro' }])
    expect(lerPreferencia('lousa.tema')).toBe('escuro')
  })

  it('arquivo ja existe: o localStorage antigo nao entra de novo (nem apaga o que o usuario mudou)', async () => {
    antigo({ 'lousa.tema': 'escuro' })
    const { f, api } = mainFalso({ existe: true, valores: { 'lousa.tema': 'claro' } })
    await carregarPreferencias(api)
    expect(f.migradas).toEqual([])
    expect(lerPreferencia('lousa.tema')).toBe('claro')
  })

  it('o main falhar na carga nao quebra: abre no padrao e ainda grava', async () => {
    const { f, api } = mainFalso({ existe: true, valores: {} })
    api.ler = () => Promise.reject(new Error('sem main'))
    await carregarPreferencias(api)
    expect(lerPreferencia('lousa.tema')).toBeNull()
    gravarPreferencia('lousa.tema', 'escuro')
    expect(f.gravadas).toEqual([['lousa.tema', 'escuro']])
  })

  it('gravar vale na hora na memoria, manda ao main e o estado vai de Salvando a Tudo salvo', async () => {
    const { f, api } = mainFalso({ existe: true, valores: {} })
    await carregarPreferencias(api)
    const avisos = vi.fn()
    aoMudarSalvamento(avisos)
    lojaDePreferencias.setItem('lousa.contexto', 'x')
    expect(lojaDePreferencias.getItem('lousa.contexto')).toBe('x')
    expect(estadoDoSalvamento().fase).toBe('salvando')
    gravarPreferencia('lousa.gaveta', 'pastas')
    f.soltar[0]!()
    await Promise.resolve()
    expect(estadoDoSalvamento().fase).toBe('salvando') // ainda falta uma
    f.soltar[1]!()
    await Promise.resolve()
    expect(estadoDoSalvamento().fase).toBe('salvo')
    expect(estadoDoSalvamento().salvoEm).toBeInstanceOf(Date)
    expect(avisos).toHaveBeenCalled()
  })

  it('chave fora da lista nao vai ao main', async () => {
    const { f, api } = mainFalso({ existe: true, valores: {} })
    await carregarPreferencias(api)
    gravarPreferencia('inventada', '1')
    expect(f.gravadas).toEqual([])
    expect(lerPreferencia('inventada')).toBeNull()
  })

  it('gravacao que falha mostra o erro; a seguinte que dar certo volta a Tudo salvo', async () => {
    const { f, api } = mainFalso({ existe: true, valores: {} })
    await carregarPreferencias(api)
    f.falhar = true
    gravarPreferencia('lousa.tema', 'escuro')
    f.soltar[0]!()
    await new Promise((r) => setTimeout(r, 0))
    expect(estadoDoSalvamento().fase).toBe('erro')
    f.falhar = false
    gravarPreferencia('lousa.tema', 'claro')
    f.soltar[1]!()
    await new Promise((r) => setTimeout(r, 0))
    expect(estadoDoSalvamento().fase).toBe('salvo')
  })

  it('salvarAgora pede ao main para gravar e descarregar, e confirma com a hora', async () => {
    const { f, api } = mainFalso({ existe: true, valores: {} })
    await carregarPreferencias(api)
    await salvarAgora()
    expect(f.salvou).toBe(1)
    expect(estadoDoSalvamento().fase).toBe('salvo')
    expect(estadoDoSalvamento().salvoEm).toBeInstanceOf(Date)
    f.falhar = true
    await salvarAgora()
    expect(estadoDoSalvamento().fase).toBe('erro')
  })
})
