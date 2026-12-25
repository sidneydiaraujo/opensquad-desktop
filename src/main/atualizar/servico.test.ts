import { describe, expect, it } from 'vitest'
import type { EstadoAgente } from '../../shared/model'
import { ESPERA_NOVA_TENTATIVA_MS, PARADO_MS } from './regras'
import { Atualizador, PRONTA_JSON, TENTATIVA_JSON } from './servico'

const PASTA = 'C:\\dados\\atualizacao'
const HASH = 'b'.repeat(64)
const EXE = 'Maozinha Setup 0.4.17.exe'

function montar(o: { versaoAtual?: string; semMexerMs?: number; estados?: (EstadoAgente | null)[]; programas?: number } = {}) {
  const disco = new Map<string, string>()
  const hashes = new Map<string, string>()
  const instalados: string[] = []
  const avisos: ({ versao: string } | null)[] = []
  let agora = 10 * ESPERA_NOVA_TENTATIVA_MS
  let consultasDeTerminal = 0
  let hashesFeitos = 0
  let carimbo = 'a'
  const a = new Atualizador({
    pasta: PASTA,
    versaoAtual: o.versaoAtual ?? '0.4.16',
    ler: (c) => disco.get(c) ?? null,
    escrever: (c, t) => void disco.set(c, t),
    apagar: (c) => void (disco.delete(c), hashes.delete(c)),
    hash: async (c) => (hashesFeitos++, hashes.get(c) ?? null),
    carimbo: (c) => (hashes.has(c) ? carimbo : null),
    semMexerMs: () => o.semMexerMs ?? PARADO_MS,
    estadosDosAgentes: () => o.estados ?? ['parado'],
    terminaisComPrograma: async () => (consultasDeTerminal++, o.programas ?? 0),
    agora: () => agora,
    instalar: (c) => void instalados.push(c),
    avisar: (p) => void avisos.push(p),
    log: () => undefined,
  })
  const pronta = (versao = '0.4.17', hash = HASH): void => {
    disco.set(`${PASTA}\\${PRONTA_JSON}`, JSON.stringify({ versao, arquivo: `Maozinha Setup ${versao}.exe`, sha256: HASH }))
    hashes.set(`${PASTA}\\Maozinha Setup ${versao}.exe`, hash)
  }
  return { a, disco, instalados, avisos, pronta, passar: (ms: number) => (agora += ms), consultas: () => consultasDeTerminal, hashesFeitos: () => hashesFeitos, tocar: () => (carimbo += 'a'), hashes }
}

describe('Atualizador (D69)', () => {
  it('sem pronta.json: nada, sem aviso e sem consultar os terminais', async () => {
    const m = montar()
    expect(await m.a.varrer()).toBe('nada')
    expect(m.avisos).toEqual([])
    expect(m.consultas()).toBe(0)
  })

  it('parado: avisa, anota a tentativa e instala o exe da pasta', async () => {
    const m = montar()
    m.pronta()
    expect(await m.a.varrer()).toBe('instalar')
    expect(m.instalados).toEqual([`${PASTA}\\${EXE}`])
    expect(m.avisos).toEqual([{ versao: '0.4.17' }])
    expect(JSON.parse(m.disco.get(`${PASTA}\\${TENTATIVA_JSON}`) ?? '{}')).toMatchObject({ versao: '0.4.17' })
  })

  it('mexendo no PC, agente trabalhando ou terminal com programa: so avisa', async () => {
    for (const o of [{ semMexerMs: 1000 }, { estados: ['trabalhando' as const] }, { estados: ['esperando' as const] }, { programas: 1 }]) {
      const m = montar(o)
      m.pronta()
      expect(await m.a.varrer()).toBe('avisar')
      expect(m.instalados).toEqual([])
      expect(m.a.pronta()).toEqual({ versao: '0.4.17' })
    }
  })

  it('D115: com o PC em uso, le o instalador uma vez so e nao abre PowerShell', async () => {
    for (const o of [{ semMexerMs: 1000 }, { estados: ['trabalhando' as const] }]) {
      const m = montar(o)
      m.pronta()
      for (let i = 0; i < 5; i++) expect(await m.a.varrer()).toBe('avisar')
      expect(m.hashesFeitos()).toBe(1)
      expect(m.consultas()).toBe(0)
    }
  })

  it('D115: instalador que mudou de tamanho ou data e conferido de novo', async () => {
    const m = montar({ semMexerMs: 1000 })
    m.pronta()
    await m.a.varrer()
    m.hashes.set(`${PASTA}\\${EXE}`, 'c'.repeat(64))
    m.tocar()
    expect(await m.a.varrer()).toBe('nada')
    expect(m.a.pronta()).toBeNull()
  })

  it('D115: antes de instalar le o instalador inteiro de novo; trocado com o mesmo carimbo, recusa', async () => {
    const o = { semMexerMs: 1000 }
    const m = montar(o)
    m.pronta()
    expect(await m.a.varrer()).toBe('avisar')
    m.hashes.set(`${PASTA}\\${EXE}`, 'c'.repeat(64))
    o.semMexerMs = PARADO_MS
    expect(await m.a.varrer()).toBe('nada')
    await expect(m.a.instalarAgora()).rejects.toThrow('Não há versão nova pronta')
    expect(m.instalados).toEqual([])
    expect(m.a.pronta()).toBeNull()
  })

  it('hash diferente ou instalador ausente: ignora', async () => {
    const m = montar()
    m.pronta('0.4.17', 'c'.repeat(64))
    expect(await m.a.varrer()).toBe('nada')
    expect(m.instalados).toEqual([])
  })

  it('se a instalacao nao trocou a versao, so tenta de novo depois de 6 h', async () => {
    const m = montar()
    m.pronta()
    await m.a.varrer()
    expect(await m.a.varrer()).toBe('avisar')
    m.passar(ESPERA_NOVA_TENTATIVA_MS)
    expect(await m.a.varrer()).toBe('instalar')
    expect(m.instalados).toHaveLength(2)
  })

  it('ja na versao nova: limpa a pasta e tira o aviso', async () => {
    const m = montar({ versaoAtual: '0.4.17' })
    m.pronta()
    m.disco.set(`${PASTA}\\${TENTATIVA_JSON}`, '{}')
    expect(await m.a.varrer()).toBe('limpar')
    expect([...m.disco.keys()]).toEqual([])
    expect(m.a.pronta()).toBeNull()
  })

  it('"Instalar agora" nao espera parar; sem versao nova, recusa', async () => {
    const m = montar({ semMexerMs: 0, estados: ['trabalhando'] })
    await expect(m.a.instalarAgora()).rejects.toThrow('Não há versão nova pronta')
    m.pronta()
    await m.a.instalarAgora()
    expect(m.instalados).toEqual([`${PASTA}\\${EXE}`])
  })
})
