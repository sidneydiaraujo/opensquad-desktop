import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { PainelAgente } from '../../shared/model'
import { ganchoDeEscrita } from './escrita'
import { ganchosDeEstado, juntarGanchos, type LidoDoGancho } from './estadoPorGancho'
import { caminhoServe, ESPERA_ESTADO_MS, ESPERA_MS, linhaDeStatus, PonteAgentes, regraDeCaminho, type DiscoPonte } from './ponte'

const PASTA = 'C:\\Users\\x\\AppData\\Roaming\\lousa-ia\\agentes'
const JSON_CLAUDE = JSON.stringify({
  model: { id: 'claude-opus-5-5', display_name: 'Opus 5.5' },
  context_window: { used_percentage: 10, context_window_size: 1_000_000 },
})

/** Disco em memoria + vigia que o teste dispara + relogio que o teste avanca. */
function montar(inicial: Record<string, string> = {}) {
  const arquivos = new Map(Object.entries(inicial).map(([n, t]) => [join(PASTA, n), Buffer.from(t)]))
  let aoMudar: ((nome: string) => void) | null = null
  let pendentes: { fn: () => void; ms: number; vivo: boolean }[] = []
  const recebidos: { quadroId: string; painel: PainelAgente }[] = []
  const escritas: string[] = []
  const estados: { quadroId: string; lido: LidoDoGancho }[] = []
  const disco: DiscoPonte = {
    criarPasta: () => undefined,
    escrever: (c, t) => void arquivos.set(c, Buffer.from(t)),
    ler: (c) => {
      const b = arquivos.get(c)
      if (!b) throw new Error('ENOENT')
      return b
    },
    apagar: (c) => void arquivos.delete(c),
    listar: () => [...arquivos.keys()].map((c) => c.slice(PASTA.length + 1)),
    vigiar: (_p, cb) => {
      aoMudar = cb
      return () => (aoMudar = null)
    },
  }
  const ponte = new PonteAgentes({
    pasta: PASTA,
    disco,
    agora: () => 1000,
    emitir: (quadroId, painel) => recebidos.push({ quadroId, painel }),
    aoEscrever: (quadroId, arquivo) => void escritas.push(`${quadroId}:${arquivo}`),
    aoEstado: (quadroId, lido) => void estados.push({ quadroId, lido }),
    adiar: (fn, ms) => {
      const p = { fn, ms, vivo: true }
      pendentes.push(p)
      return () => (p.vivo = false)
    },
  })
  const claudeGrava = (quadroId: string, texto: string): void => {
    arquivos.set(join(PASTA, `${quadroId}.json`), Buffer.from(texto))
    aoMudar?.(`${quadroId}.json`)
  }
  const passarTempo = (): void => {
    const agora = pendentes
    pendentes = []
    for (const p of agora) if (p.vivo) p.fn()
  }
  const ganchoGrava = (quadroId: string, texto: string): void => {
    arquivos.set(join(PASTA, `${quadroId}.escrita.json`), Buffer.from(texto))
    aoMudar?.(`${quadroId}.escrita.json`)
  }
  const estadoGrava = (quadroId: string, texto: string): void => {
    arquivos.set(join(PASTA, `${quadroId}.estado.json`), Buffer.from(texto))
    aoMudar?.(`${quadroId}.estado.json`)
  }
  return {
    ponte,
    arquivos,
    recebidos,
    escritas,
    estados,
    estadoGrava,
    claudeGrava,
    ganchoGrava,
    passarTempo,
    vigiando: () => aoMudar !== null,
    pendentes: () => pendentes,
  }
}

describe('regraDeCaminho (D68)', () => {
  it('caminho do Windows vira o formato POSIX do Claude, a partir da raiz do disco', () => {
    expect(regraDeCaminho('C:\\Users\\ana\\Maozinha\\compartilhado\\empresa\\')).toBe('//c/Users/ana/Maozinha/compartilhado/empresa')
  })
})

describe('PonteAgentes', () => {
  it('preparar com pasta so de leitura nega a edicao nela (D68)', () => {
    const { ponte, arquivos } = montar()
    ponte.preparar('q1', ['D:\\repos\\comp'])
    const { permissions } = JSON.parse(arquivos.get(join(PASTA, 'q1.settings.json'))!.toString()) as { permissions: { deny?: string[] } }
    expect(permissions.deny).toEqual(['Edit(//d/repos/comp/**)'])
  })

  it('preparar grava o settings com a linha de status e devolve o caminho', () => {
    const { ponte, arquivos } = montar()
    const settings = ponte.preparar('q1')
    expect(settings).toBe(join(PASTA, 'q1.settings.json'))
    expect(JSON.parse(arquivos.get(join(PASTA, 'q1.settings.json'))!.toString())).toEqual({
      statusLine: { type: 'command', command: 'findstr "^" > "C:/Users/x/AppData/Roaming/lousa-ia/agentes/q1.json"' },
      // D63: os ganchos de estado entram junto com o de escrita, sem apagar o PostToolUse dele
      hooks: juntarGanchos(ganchoDeEscrita(join(PASTA, 'q1.escrita.json')), ganchosDeEstado(join(PASTA, 'q1.estado.json'))),
      permissions: { allow: ['criar_colegas', 'esperar_colegas', 'ler_blocos', 'criar_blocos', 'atualizar_blocos'].map((n) => `mcp__maozinha__${n}`) },
      // A31: sem a aceleracao do Claude, cada giro da roda rola 3 linhas
      wheelScrollAccelerationEnabled: false,
    })
  })

  it('o settings tem os dois PostToolUse: o de escrita (A16) e o de estado (D63)', () => {
    const { ponte, arquivos } = montar()
    ponte.preparar('q1')
    const { hooks } = JSON.parse(arquivos.get(join(PASTA, 'q1.settings.json'))!.toString()) as { hooks: Record<string, { matcher?: string }[]> }
    expect(hooks.PostToolUse?.map((h) => h.matcher)).toEqual(['Write|Edit|MultiEdit|NotebookEdit', '*'])
    expect(Object.keys(hooks)).toContain('SessionEnd')
  })

  it('com o lembrete do kanban (D99): grava o texto e poe o gancho sincrono no UserPromptSubmit', () => {
    const { ponte, arquivos } = montar()
    ponte.preparar('q1', [], 'Mãozinha · kanban: lembre do card')
    expect(arquivos.get(join(PASTA, 'q1.lembrete.txt'))?.toString()).toBe('Mãozinha · kanban: lembre do card')
    const { hooks } = JSON.parse(arquivos.get(join(PASTA, 'q1.settings.json'))!.toString()) as { hooks: Record<string, { hooks: { command: string; async?: boolean }[] }[]> }
    const lembrete = hooks.UserPromptSubmit?.at(-1)?.hooks[0]
    expect(lembrete).toEqual({ type: 'command', command: 'findstr "^" "C:/Users/x/AppData/Roaming/lousa-ia/agentes/q1.lembrete.txt"' })
    expect(hooks.UserPromptSubmit).toHaveLength(2) // o de estado continua
  })

  it('sem o lembrete: nenhum gancho a mais e o texto de antes sai', () => {
    const { ponte, arquivos } = montar({ 'q1.lembrete.txt': 'velho' })
    ponte.preparar('q1')
    expect(arquivos.has(join(PASTA, 'q1.lembrete.txt'))).toBe(false)
    const { hooks } = JSON.parse(arquivos.get(join(PASTA, 'q1.settings.json'))!.toString()) as { hooks: Record<string, unknown[]> }
    expect(hooks.UserPromptSubmit).toHaveLength(1)
  })

  it('preparar apaga o estado da conversa anterior', () => {
    const { ponte, arquivos } = montar({ 'q1.estado.json': '{"hook_event_name":"Stop"}' })
    ponte.preparar('q1')
    expect(arquivos.has(join(PASTA, 'q1.estado.json'))).toBe(false)
  })

  it('o gancho de estado grava: le logo, traduz e avisa; evento que nao muda nada fica quieto', () => {
    const { ponte, estados, estadoGrava, passarTempo, pendentes, recebidos } = montar()
    ponte.iniciar([])
    estadoGrava('q1', '{"hook_event_name":"UserPromptSubmit","prompt":"oi"}')
    expect(pendentes().map((p) => p.ms)).toEqual([ESPERA_ESTADO_MS])
    passarTempo()
    estadoGrava('q1', '{"hook_event_name":"SubagentStop"}')
    passarTempo()
    estadoGrava('q1', 'quebrado')
    passarTempo()
    expect(estados).toEqual([{ quadroId: 'q1', lido: { aviso: { estado: 'trabalhando' } } }])
    expect(recebidos).toEqual([]) // nao e o painel
  })

  it('id fora do formato nao vira nome de arquivo', () => {
    const { ponte, arquivos } = montar()
    expect(ponte.preparar('..\\..\\x')).toBeNull()
    expect(ponte.preparar('a b')).toBeNull()
    expect(arquivos.size).toBe(0)
  })

  it('o Claude grava: 250 ms depois do ultimo aviso le uma vez, avisa e guarda o ultimo', () => {
    const { ponte, recebidos, claudeGrava, passarTempo, pendentes } = montar()
    ponte.iniciar([])
    claudeGrava('q1', '{"model":')
    claudeGrava('q1', JSON_CLAUDE)
    expect(pendentes().map((p) => p.ms)).toEqual([ESPERA_MS, ESPERA_MS])
    passarTempo()
    expect(recebidos).toHaveLength(1)
    expect(recebidos[0]?.quadroId).toBe('q1')
    expect(recebidos[0]?.painel.modelo?.nome).toBe('Opus 5.5')
    expect(ponte.ultimo('q1')?.contexto).toEqual({ usado: 10, tamanho: 1_000_000, tokens: 0 })
    expect(ponte.ultimo('q2')).toBeNull()
  })

  it('JSON quebrado ou arquivo que sumiu: nada e avisado; settings e nome estranho sao ignorados', () => {
    const { ponte, recebidos, claudeGrava, passarTempo, arquivos } = montar()
    ponte.iniciar([])
    claudeGrava('q1', 'nao e json')
    passarTempo()
    claudeGrava('q2', JSON_CLAUDE)
    arquivos.delete(join(PASTA, 'q2.json'))
    passarTempo()
    claudeGrava('q1.settings', JSON_CLAUDE) // o proprio settings mudando
    passarTempo()
    expect(recebidos).toEqual([])
  })

  it('esquecer apaga os dois arquivos, o ultimo painel e a leitura pendente', () => {
    const { ponte, recebidos, claudeGrava, passarTempo, arquivos } = montar()
    ponte.iniciar([])
    ponte.preparar('q1')
    claudeGrava('q1', JSON_CLAUDE)
    passarTempo()
    claudeGrava('q1', JSON_CLAUDE)
    ponte.esquecer('q1')
    passarTempo()
    expect(recebidos).toHaveLength(1)
    expect(ponte.ultimo('q1')).toBeNull()
    expect(arquivos.size).toBe(0)
  })

  it('ao iniciar, apaga so os arquivos de quadros que nao existem mais', () => {
    const { ponte, arquivos, vigiando } = montar({
      'q1.json': '{}',
      'q1.settings.json': '{}',
      'velho.json': '{}',
      'velho.settings.json': '{}',
      'leia-me.txt': 'x',
    })
    ponte.iniciar(['q1'])
    expect([...arquivos.keys()].map((c) => c.slice(PASTA.length + 1)).sort()).toEqual([
      'leia-me.txt',
      'q1.json',
      'q1.settings.json',
    ])
    expect(vigiando()).toBe(true)
    ponte.parar()
    expect(vigiando()).toBe(false)
  })
})

describe('PonteAgentes: onde o agente salva (A16)', () => {
  const WRITE = JSON.stringify({ tool_name: 'Write', tool_input: { file_path: 'C:\\p\\app\\a.ts' } })

  it('o gancho grava, a ponte le 250 ms depois e conta o arquivo; nao vira painel', () => {
    const { ponte, recebidos, escritas, ganchoGrava, passarTempo } = montar()
    ponte.iniciar([])
    ganchoGrava('q1', WRITE)
    ganchoGrava('q1', WRITE)
    passarTempo()
    expect(escritas).toEqual(['q1:C:\\p\\app\\a.ts'])
    expect(recebidos).toEqual([])
  })

  it('esquecer apaga o arquivo da escrita e a leitura pendente', () => {
    const { ponte, escritas, ganchoGrava, passarTempo, arquivos } = montar()
    ponte.iniciar([])
    ganchoGrava('q1', WRITE)
    ponte.esquecer('q1')
    passarTempo()
    expect(escritas).toEqual([])
    expect(arquivos.size).toBe(0)
  })

  it('ao iniciar, a escrita de quadro que nao existe mais vai embora', () => {
    const { ponte, arquivos } = montar({ 'q1.escrita.json': '{}', 'velho.escrita.json': '{}' })
    ponte.iniciar(['q1'])
    expect([...arquivos.keys()].map((c) => c.slice(PASTA.length + 1))).toEqual(['q1.escrita.json'])
  })
})

describe('linhaDeStatus e caminhoServe', () => {
  it('barra normal e aspas duplas, que o bash, o cmd e o PowerShell entendem', () => {
    expect(linhaDeStatus('C:\\a b\\q1.json').command).toBe('findstr "^" > "C:/a b/q1.json"')
  })

  it('caminho com $, crase, %, ! ou aspas fica sem painel', () => {
    expect(caminhoServe('C:\\Users\\Maria Jose\\AppData')).toBe(true)
    for (const ruim of ['C:\\Users\\a$b', 'C:\\x`y', 'C:\\%TEMP%', 'C:\\oi!', 'C:\\"x"']) {
      expect(caminhoServe(ruim), ruim).toBe(false)
    }
  })
})
