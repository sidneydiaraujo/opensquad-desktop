import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Telinha } from './telinha'
import { LIMITE_MS, PreparoDosAgentes, QUIETO_MS, opcaoMarcada, perguntaDaPasta, precisaDoUsuario } from './preparo'

const CWD = 'C:\\Users\\eu\\proj\\app'
const HOME = 'C:\\Users\\eu'
const TAMANHO = { cols: 80, rows: 24 }
// como o Claude 2.1.357 desenha (provas/apoio/sondar-abertura.mjs, 23/12/2026)
const PERGUNTA = `\x1b[2J\x1b[H\r\n \x1b[1mTrust this folder?\x1b[m\x1b[5;1H \x1b[2m│ \x1b[22m${CWD}\x1b[8;1H Files here can run code without asking.\x1b[11;1H \x1b[38;2;177;185;249m> No, exit\x1b[m\r\n   Yes, I trust this folder`
const SIM_MARCADO = '\x1b[m\x1b[11;1H   No, exit\r\n \x1b[38;2;177;185;249m> Yes, I trust this folder\x1b[m'
const naTela = (dados: string): string => {
  const t = new Telinha(80, 24)
  t.escrever(dados)
  return t.texto()
}

function montar() {
  const escritos: string[] = []
  const fases: string[] = []
  const preparo = new PreparoDosAgentes({
    home: HOME,
    escrever: (_id, d) => escritos.push(d),
    avisar: (_id, f) => fases.push(f),
    anotar: () => undefined,
  })
  return { preparo, escritos, fases }
}

describe('regras da pergunta', () => {
  it('so a pergunta de confianca, com a pasta do quadro escrita nela (mesmo cortada em linhas)', () => {
    const t = naTela(PERGUNTA)
    expect(perguntaDaPasta('claude', t, CWD, HOME)).toBe(true)
    expect(perguntaDaPasta('claude', t.replace('proj\\', 'proj\\\n'), CWD, HOME)).toBe(true)
    expect(perguntaDaPasta('claude', t, 'C:\\outra', HOME)).toBe(false)
    // caminho comprido: "inicio… [+N chars] …fim" (visto no 2.1.357), com as barras do quadro
    const curto = t.replace(CWD, 'C:\\Users\\e… [+4 chars] …oj\\app')
    expect(perguntaDaPasta('claude', curto, CWD, HOME)).toBe(true)
    expect(perguntaDaPasta('claude', curto, 'C:\\Users\\eu\\outro-proj\\app', HOME)).toBe(false)
    expect(perguntaDaPasta('claude', `Do you want to run rm? Yes / No in ${CWD}`, CWD, HOME)).toBe(false)
    expect(perguntaDaPasta('codex', '~\\proj\\app\n› 1. Trust and continue\n2. Back to Agent Command Center', CWD, HOME)).toBe(true)
  })

  it('a opcao marcada e a do ultimo desenho', () => {
    expect(opcaoMarcada('claude', naTela(PERGUNTA))).toBe('nao')
    expect(opcaoMarcada('claude', naTela(PERGUNTA + SIM_MARCADO))).toBe('sim')
    expect(opcaoMarcada('codex', '› 1. Trust and continue')).toBe('sim')
    expect(opcaoMarcada('codex', '› 2. Back to Agent Command Center')).toBe('nao')
  })

  it('login e programa que falta pedem o usuario', () => {
    expect(precisaDoUsuario('1. Sign in with ChatGPT')).toBe(true)
    expect(precisaDoUsuario('+ FullyQualifiedErrorId : CommandNotFoundException')).toBe(true)
    expect(precisaDoUsuario('Welcome back')).toBe(false)
  })
})

describe('PreparoDosAgentes', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('Claude: marca o "Yes", so entao da Enter, e fica pronto com a linha de status', () => {
    const { preparo, escritos, fases } = montar()
    preparo.comecar('q1', 'claude', CWD, TAMANHO)
    preparo.aoDados('q1', PERGUNTA)
    vi.advanceTimersByTime(300)
    expect(escritos).toEqual(['\x1b[B'])
    vi.advanceTimersByTime(1000)
    expect(escritos).toEqual(['\x1b[B']) // o "Yes" ainda nao apareceu marcado
    preparo.aoDados('q1', SIM_MARCADO)
    vi.advanceTimersByTime(300)
    expect(escritos).toEqual(['\x1b[B', '\r'])
    preparo.aoDados('q1', 'Welcome back')
    vi.advanceTimersByTime(300)
    preparo.pronto('q1')
    expect(fases).toEqual(['confiando', 'ligando', 'pronto'])
    expect(preparo.fase('q1')).toBeNull()
  })

  it('"Yes" que nunca fica marcado: nenhum Enter, mostra o terminal', () => {
    const { preparo, escritos, fases } = montar()
    preparo.comecar('q1', 'claude', CWD, TAMANHO)
    preparo.aoDados('q1', PERGUNTA)
    vi.advanceTimersByTime(9000)
    expect(escritos.length).toBeGreaterThan(2) // a tecla perdida e repetida
    expect(escritos).not.toContain('\r')
    expect(fases.at(-1)).toBe('aberto')
  })

  it('pergunta de outra pasta nao e respondida', () => {
    const { preparo, escritos, fases } = montar()
    preparo.comecar('q1', 'claude', 'C:\\outra', TAMANHO)
    preparo.aoDados('q1', PERGUNTA)
    vi.advanceTimersByTime(QUIETO_MS + 500)
    expect(escritos).toEqual([])
    expect(fases.at(-1)).toBe('aberto')
  })

  it('Codex: a caixa firme e pronto; se a pergunta vem depois dela, responde antes', () => {
    const { preparo, escritos, fases } = montar()
    preparo.comecar('x1', 'codex', CWD, TAMANHO)
    preparo.aoDados('x1', 'Ask Codex to do anything\r\n? for shortcuts')
    vi.advanceTimersByTime(1500)
    preparo.aoDados('x1', '\r\n~\\proj\\app\r\n› 1. Trust and continue\r\n  2. Back to Agent Command Center')
    vi.advanceTimersByTime(300)
    expect(escritos).toEqual(['\r'])
    preparo.aoDados('x1', 'Ask Codex to do anything')
    vi.advanceTimersByTime(5500)
    expect(fases.at(-1)).toBe('pronto')
  })

  it('Codex: pergunta atrasada, depois de liberado, ainda e respondida; permissao de comando nao', () => {
    const { preparo, escritos } = montar()
    preparo.comecar('x1', 'codex', CWD, TAMANHO)
    preparo.pronto('x1') // o arquivo da conversa sozinho nao libera
    preparo.aoDados('x1', 'Ask Codex to do anything')
    expect(preparo.fase('x1')).not.toBeNull()
    vi.advanceTimersByTime(3000)
    expect(preparo.fase('x1')).toBeNull()
    expect(preparo.segurar('x1', 'oi')).toBe(false)
    preparo.aoDados('x1', `\r\nAllow Codex to run rm in ${CWD}?\r\n› 1. Yes`)
    vi.advanceTimersByTime(1000)
    expect(escritos).toEqual([])
    preparo.aoDados('x1', `\r\n${CWD}\r\n› 1. Trust and continue\r\n  2. Back to Agent Command Center`)
    vi.advanceTimersByTime(300)
    expect(escritos).toEqual(['\r'])
  })

  it('o digitado enquanto abre espera o agente ficar pronto; se for parar em outra tela, nao vai', () => {
    const { preparo, escritos } = montar()
    preparo.comecar('q1', 'claude', CWD, TAMANHO)
    expect(preparo.segurar('q1', 'oi\r')).toBe(true)
    expect(preparo.segurar('q1', '\x1b[B', false)).toBe(true) // seta mudaria a opcao
    expect(preparo.segurar('q1', '\x1b[1;1R', false)).toBe(false) // resposta do proprio terminal
    preparo.pronto('q1')
    expect(escritos).toEqual(['oi\r'])
    expect(preparo.segurar('q1', 'x')).toBe(false)
    preparo.comecar('q2', 'claude', CWD, TAMANHO)
    preparo.segurar('q2', 'segredo\r')
    preparo.aoDados('q2', 'Select login method')
    vi.advanceTimersByTime(300)
    expect(escritos).toEqual(['oi\r'])
  })

  it('nunca segura a tela alem do limite, nem com saida sem parar', () => {
    const { preparo, fases } = montar()
    preparo.comecar('q1', 'claude', CWD, TAMANHO)
    for (let t = 0; t <= LIMITE_MS + 1000; t += 1000) {
      preparo.aoDados('q1', 'girando ')
      vi.advanceTimersByTime(1000)
    }
    expect(fases.at(-1)).toBe('aberto')
  })
})
