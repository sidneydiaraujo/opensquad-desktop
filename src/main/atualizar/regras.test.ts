import { describe, expect, it } from 'vitest'
import { compararVersoes, ESPERA_NOVA_TENTATIVA_MS, estaParado, lerPronta, oQueFazer, PARADO_MS, type Pronta } from './regras'

const HASH = 'a'.repeat(64)
const PRONTA: Pronta = { versao: '0.4.17', arquivo: 'Maozinha Setup 0.4.17.exe', sha256: HASH }

describe('compararVersoes', () => {
  it('compara numero a numero', () => {
    expect(compararVersoes('0.4.10', '0.4.9')).toBeGreaterThan(0)
    expect(compararVersoes('0.4.16', '0.5.0')).toBeLessThan(0)
    expect(compararVersoes('1.0.0', '1.0.0')).toBe(0)
  })
})

describe('lerPronta', () => {
  it('aceita o pronta.json do dist', () => {
    expect(lerPronta({ versao: '0.4.17', arquivo: 'Maozinha Setup 0.4.17.exe', sha256: HASH.toUpperCase() })).toEqual(PRONTA)
  })

  it('recusa nome de outra versao, caminho, hash ruim e lixo', () => {
    expect(lerPronta({ ...PRONTA, arquivo: 'Maozinha Setup 0.4.18.exe' })).toBeNull()
    expect(lerPronta({ ...PRONTA, arquivo: '..\\Maozinha Setup 0.4.17.exe' })).toBeNull()
    expect(lerPronta({ ...PRONTA, arquivo: 'outro.exe' })).toBeNull()
    expect(lerPronta({ ...PRONTA, sha256: 'xyz' })).toBeNull()
    expect(lerPronta({ ...PRONTA, versao: '0.4' })).toBeNull()
    expect(lerPronta(null)).toBeNull()
    expect(lerPronta('0.4.17')).toBeNull()
  })
})

describe('estaParado', () => {
  const base = { semMexerMs: PARADO_MS, estadosDosAgentes: ['parado', 'terminou', null] as const, terminaisComPrograma: 0 }

  it('10 min sem mexer, agentes parados e terminais livres', () => {
    expect(estaParado({ ...base, estadosDosAgentes: [...base.estadosDosAgentes] })).toBe(true)
  })

  it('mexeu ha pouco, agente trabalhando ou esperando, ou terminal com programa: nao', () => {
    expect(estaParado({ ...base, estadosDosAgentes: [], semMexerMs: PARADO_MS - 1 })).toBe(false)
    expect(estaParado({ ...base, estadosDosAgentes: ['trabalhando'] })).toBe(false)
    expect(estaParado({ ...base, estadosDosAgentes: ['esperando'] })).toBe(false)
    expect(estaParado({ ...base, estadosDosAgentes: [], terminaisComPrograma: 1 })).toBe(false)
  })
})

describe('oQueFazer', () => {
  const base = { pronta: PRONTA, versaoAtual: '0.4.16', parado: true, tentativa: null, agora: 10 * ESPERA_NOVA_TENTATIVA_MS }

  it('sem pronta, nada; pronta velha ou igual, limpar', () => {
    expect(oQueFazer({ ...base, pronta: null })).toBe('nada')
    expect(oQueFazer({ ...base, versaoAtual: '0.4.17' })).toBe('limpar')
    expect(oQueFazer({ ...base, versaoAtual: '0.5.0' })).toBe('limpar')
  })

  it('parado instala; mexendo, so avisa', () => {
    expect(oQueFazer(base)).toBe('instalar')
    expect(oQueFazer({ ...base, parado: false })).toBe('avisar')
  })

  it('a mesma versao so e tentada de novo depois de 6 h', () => {
    const agora = base.agora
    expect(oQueFazer({ ...base, tentativa: { versao: '0.4.17', quando: agora - 60_000 } })).toBe('avisar')
    expect(oQueFazer({ ...base, tentativa: { versao: '0.4.17', quando: agora - ESPERA_NOVA_TENTATIVA_MS } })).toBe('instalar')
    expect(oQueFazer({ ...base, tentativa: { versao: '0.4.16', quando: agora } })).toBe('instalar')
  })
})
