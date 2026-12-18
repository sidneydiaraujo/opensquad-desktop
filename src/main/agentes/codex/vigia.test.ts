import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { PainelAgente } from '../../../shared/model'
import type { LidoDoGancho } from '../estadoPorGancho'
import { acharArquivoDaSessao, conversaPrincipal, idDoArquivo, mesmaPasta, pastasRecentes } from './arquivos'
import { VigiaCodex, type DiscoCodex } from './vigia'

const HOME = 'C:\\h\\.codex-x'
const AGORA = new Date(2026, 11, 15, 14, 0).getTime()
const HOJE = pastasRecentes(HOME, AGORA)[0] ?? ''
const ID1 = '01a27ad1-99bc-7f41-a76e-3d321ec18379'
const ID2 = '01a27ad1-99bc-7f41-a76e-3d321ec18380'
const ID3 = '01a27ad1-99bc-7f41-a76e-3d321ec18381'
const nome = (id: string): string => `rollout-2026-12-15T14-48-12-${id}.jsonl`

const meta = (id: string, cwd: string): string => `${JSON.stringify({ type: 'session_meta', payload: { id, cwd } })}\n`
/** O revisor "codex-auto-review": subagente na mesma pasta, com a conversa que o chamou. */
const revisor = (id: string, cwd: string, pai: string): string =>
  `${JSON.stringify({ type: 'session_meta', payload: { id, cwd, parent_thread_id: pai, source: { subagent: { other: 'guardian' } } } })}\n`
const ev = (payload: object): string => `${JSON.stringify({ type: 'event_msg', payload })}\n`

function discoFalso(): DiscoCodex & { arquivos: Map<string, string> } {
  const arquivos = new Map<string, string>()
  return {
    arquivos,
    listar: (pasta) => {
      const filhos = new Set<string>()
      for (const caminho of arquivos.keys()) {
        if (caminho.startsWith(`${pasta}\\`)) filhos.add(caminho.slice(pasta.length + 1).split('\\')[0] ?? '')
      }
      return [...filhos]
    },
    tamanho: (a) => (arquivos.has(a) ? Buffer.byteLength(arquivos.get(a) ?? '') : null),
    ler: (a, inicio, fim) => Buffer.from(arquivos.get(a) ?? '').subarray(inicio, fim),
  }
}

function montar(disco = discoFalso()) {
  const estados: [string, LidoDoGancho][] = []
  const paineis: [string, PainelAgente][] = []
  const sessoes: [string, string][] = []
  const vigia = new VigiaCodex({
    disco,
    agora: () => AGORA,
    aoEstado: (id, l) => estados.push([id, l]),
    aoPainel: (id, p) => paineis.push([id, p]),
    aoSessao: (id, s) => sessoes.push([id, s]),
  })
  return { disco, vigia, estados, paineis, sessoes }
}

describe('arquivos do Codex', () => {
  it('id do nome, pastas de hoje e ontem, mesma pasta', () => {
    expect(idDoArquivo(nome(ID1))).toBe(ID1)
    expect(idDoArquivo('history.jsonl')).toBeNull()
    expect(pastasRecentes(HOME, AGORA)).toEqual([join(HOME, 'sessions', '2026', '12', '15'), join(HOME, 'sessions', '2026', '12', '14')])
    expect(mesmaPasta('C:\\Users\\X\\proj\\', 'c:/users/x/proj')).toBe(true)
    expect(mesmaPasta('C:\\proj', 'C:\\proj2')).toBe(false)
  })

  it('acha o arquivo de uma conversa antiga pelo id', () => {
    const { disco } = montar()
    const antigo = join(HOME, 'sessions', '2026', '11', '02', nome(ID2))
    disco.arquivos.set(antigo, meta(ID2, 'C:\\p'))
    expect(acharArquivoDaSessao(HOME, ID2, disco)).toBe(antigo)
    expect(acharArquivoDaSessao(HOME, ID1, disco)).toBeNull()
  })

  it('conversa a retomar: a propria; a de quem chamou o revisor; null se sumiu', () => {
    const { disco } = montar()
    disco.arquivos.set(join(HOJE, nome(ID1)), meta(ID1, 'C:\\p'))
    disco.arquivos.set(join(HOJE, nome(ID3)), revisor(ID3, 'C:\\p', ID1))
    disco.arquivos.set(join(HOJE, nome(ID2)), revisor(ID2, 'C:\\p', '01a27ad1-0000-7f41-a76e-3d321ec18300'))
    expect(conversaPrincipal(HOME, ID1, disco)).toBe(ID1)
    expect(conversaPrincipal(HOME, ID3, disco)).toBe(ID1)
    expect(conversaPrincipal(HOME, ID2, disco)).toBeNull() // o pai nao existe mais
    expect(conversaPrincipal(HOME, '01a27ad1-1111-7f41-a76e-3d321ec18300', disco)).toBeNull()
  })
})

describe('VigiaCodex', () => {
  it('conversa nova: toma o arquivo da mesma pasta e avisa o estado e o painel', () => {
    const { disco, vigia, estados, paineis, sessoes } = montar()
    const velho = join(HOJE, nome(ID2))
    disco.arquivos.set(velho, meta(ID2, 'C:\\proj'))
    vigia.acompanhar('q1', { home: HOME, cwd: 'C:\\proj' })
    vigia.passo()
    expect(sessoes).toEqual([]) // o arquivo de antes de abrir nao e desta conversa

    const novo = join(HOJE, nome(ID1))
    disco.arquivos.set(novo, meta(ID1, 'c:/proj') + ev({ type: 'task_started' }))
    vigia.passo()
    expect(sessoes).toEqual([['q1', ID1]])
    expect(estados).toEqual([['q1', { aviso: { estado: 'trabalhando' } }]])

    disco.arquivos.set(novo, `${disco.arquivos.get(novo)}${ev({ type: 'token_count', rate_limits: { primary: { used_percent: 9, window_minutes: 300 } } })}`)
    disco.arquivos.set(novo, `${disco.arquivos.get(novo)}${ev({ type: 'task_complete', last_agent_message: 'ok' })}`)
    vigia.passo()
    expect(estados.at(-1)).toEqual(['q1', { aviso: { estado: 'terminou', mensagem: 'ok' } }])
    expect(paineis.at(-1)?.[1].limites?.cincoHoras).toEqual({ usado: 9, zeraEm: null })
  })

  it('o revisor na mesma pasta nao vira a conversa do quadro nem avisa terminou', () => {
    const { disco, vigia, estados, sessoes } = montar()
    vigia.acompanhar('q1', { home: HOME, cwd: 'C:\\proj' })
    disco.arquivos.set(join(HOJE, nome(ID1)), meta(ID1, 'C:\\proj') + ev({ type: 'task_started' }))
    vigia.passo()
    disco.arquivos.set(join(HOJE, nome(ID3)), revisor(ID3, 'C:\\proj', ID1) + ev({ type: 'task_started' }) + ev({ type: 'task_complete' }))
    vigia.passo()
    expect(sessoes).toEqual([['q1', ID1]])
    expect(estados).toEqual([['q1', { aviso: { estado: 'trabalhando' } }]])
  })

  it('o /compact pedido pelo Mãozinha termina em parado, sem alarme; o turno seguinte volta a avisar', () => {
    const { disco, vigia, estados } = montar()
    vigia.acompanhar('q1', { home: HOME, cwd: 'C:\\proj' })
    const arquivo = join(HOJE, nome(ID1))
    const mais = (s: string): void => void disco.arquivos.set(arquivo, (disco.arquivos.get(arquivo) ?? '') + s)
    mais(meta(ID1, 'C:\\proj'))
    vigia.passo()
    vigia.pediuCompactar('q1')
    mais(ev({ type: 'task_started' }) + `${JSON.stringify({ type: 'compacted', payload: {} })}\n` + ev({ type: 'task_complete' }))
    vigia.passo()
    expect(estados.at(-1)).toEqual(['q1', { aviso: { estado: 'parado' } }])
    mais(ev({ type: 'task_started' }) + ev({ type: 'task_complete' }))
    vigia.passo()
    expect(estados.at(-1)).toEqual(['q1', { aviso: { estado: 'terminou' } }])
  })

  it('compactar pedido que nao aconteceu nao engole o proximo terminou', () => {
    const { disco, vigia, estados } = montar()
    vigia.acompanhar('q1', { home: HOME, cwd: 'C:\\proj' })
    vigia.pediuCompactar('q1')
    disco.arquivos.set(join(HOJE, nome(ID1)), meta(ID1, 'C:\\proj') + ev({ type: 'task_complete' }))
    vigia.passo()
    expect(estados).toEqual([['q1', { aviso: { estado: 'terminou' } }]])
  })

  it('linha pela metade espera o resto no proximo passo', () => {
    const { disco, vigia, estados } = montar()
    vigia.acompanhar('q1', { home: HOME, cwd: 'C:\\proj' })
    const arquivo = join(HOJE, nome(ID1))
    const fim = ev({ type: 'task_complete' })
    disco.arquivos.set(arquivo, meta(ID1, 'C:\\proj') + fim.slice(0, 10))
    vigia.passo()
    expect(estados).toEqual([])
    disco.arquivos.set(arquivo, meta(ID1, 'C:\\proj') + fim)
    vigia.passo()
    expect(estados).toEqual([['q1', { aviso: { estado: 'terminou' } }]])
  })

  it('outra pasta ou arquivo de outro quadro nao e tomado', () => {
    const { disco, vigia, sessoes } = montar()
    vigia.acompanhar('q1', { home: HOME, cwd: 'C:\\proj' })
    vigia.acompanhar('q2', { home: HOME, cwd: 'C:\\proj' })
    disco.arquivos.set(join(HOJE, nome(ID2)), meta(ID2, 'C:\\outro'))
    disco.arquivos.set(join(HOJE, nome(ID1)), meta(ID1, 'C:\\proj'))
    vigia.passo()
    expect(sessoes).toEqual([['q1', ID1]])
  })

  it('primeira linha ainda sem fim: tenta de novo depois', () => {
    const { disco, vigia, sessoes } = montar()
    vigia.acompanhar('q1', { home: HOME, cwd: 'C:\\proj' })
    const arquivo = join(HOJE, nome(ID1))
    disco.arquivos.set(arquivo, meta(ID1, 'C:\\proj').slice(0, 20))
    vigia.passo()
    disco.arquivos.set(arquivo, meta(ID1, 'C:\\proj'))
    vigia.passo()
    expect(sessoes).toEqual([['q1', ID1]])
  })

  it('retomada: o historico so enche o painel; o estado vem do que chega depois', () => {
    const { disco, vigia, estados, paineis, sessoes } = montar()
    const antigo = join(HOME, 'sessions', '2026', '11', '02', nome(ID2))
    disco.arquivos.set(antigo, meta(ID2, 'C:\\proj') + ev({ type: 'thread_settings_applied', thread_settings: { model: 'gpt-x' } }) + ev({ type: 'task_complete' }))
    vigia.acompanhar('q1', { home: HOME, cwd: 'C:\\proj', sessaoId: ID2 })
    expect(estados).toEqual([])
    expect(sessoes).toEqual([['q1', ID2]]) // fica guardada no quadro
    expect(paineis.at(-1)?.[1].modelo).toEqual({ id: 'gpt-x', nome: 'gpt-x' })
    disco.arquivos.set(antigo, `${disco.arquivos.get(antigo)}${ev({ type: 'task_started' })}`)
    vigia.passo()
    expect(estados).toEqual([['q1', { aviso: { estado: 'trabalhando' } }]])
  })

  it('esquecido nao e mais lido', () => {
    const { disco, vigia, sessoes } = montar()
    vigia.acompanhar('q1', { home: HOME, cwd: 'C:\\proj' })
    vigia.esquecer('q1')
    disco.arquivos.set(join(HOJE, nome(ID1)), meta(ID1, 'C:\\proj'))
    vigia.passo()
    expect(sessoes).toEqual([])
    expect(vigia.acompanhando('q1')).toBe(false)
  })
})
