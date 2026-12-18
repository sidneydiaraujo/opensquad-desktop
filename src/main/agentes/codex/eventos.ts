// Estado do agente Codex pelo arquivo da conversa (T48.4, D101). O Codex 0.175 grava cada conversa em
// <CODEX_HOME>\sessions\AAAA\MM\DD\rollout-<hora>-<id>.jsonl, uma linha JSON por evento: o comeco e o fim de
// cada turno, o modelo, o uso do contexto e os limites do plano (5 h e semana). O Mãozinha so le esse
// arquivo: nada de gancho, nada de flag e nada gravado na pasta da conta. Puro.
import { ESFORCOS_CODEX, type AvisoAgente, type EsforcoCodex, type Limite, type PainelAgente } from '../../../shared/model'
import type { LidoDoGancho } from '../estadoPorGancho'

const MAIOR_MENSAGEM = 200
const JANELA_5H_MIN = 300
const JANELA_SEMANA_MIN = 10080

/** O que uma linha do arquivo diz; vazio = nada que interesse. */
export interface LidoDoCodex {
  /** Da primeira linha (session_meta): o id para o `codex resume` e a pasta onde a conversa abriu. */
  sessao?: { id: string; cwd: string }
  /**
   * A primeira linha e de um subagente (o revisor "codex-auto-review" grava a conversa dele na mesma pasta, com
   * um turno a cada aprovacao): nao e a conversa do quadro. `pai` = a conversa que o chamou, se veio.
   */
  subagente?: { pai: string | null }
  /** O Codex resumiu a conversa (linha `compacted`): o /compact pedido pelo Mãozinha abre e fecha um turno so disso. */
  compactou?: true
  estado?: LidoDoGancho
  /** Pedacos do painel (modelo, esforco, contexto, limites); a vigia junta com o anterior. */
  painel?: Partial<Omit<PainelAgente, 'quando'>>
}

type Obj = Record<string, unknown>

const ehObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const texto = (v: unknown): string | undefined => (typeof v === 'string' && v !== '' ? v : undefined)
const numero = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

function limpar(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined
  const limpo = v.replace(/[\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').trim()
  return limpo === '' ? undefined : limpo.slice(0, MAIOR_MENSAGEM)
}

const porcento = (v: number): number => Math.min(100, Math.max(0, Math.round(v)))

function limite(v: unknown): Limite | null {
  if (!ehObj(v)) return null
  const usado = numero(v.used_percent)
  if (usado === undefined) return null
  const zera = numero(v.resets_at)
  return { usado: porcento(usado), zeraEm: zera === undefined ? null : zera * 1000 }
}

/** primary e secondary pela janela (300 min e 10080 min); sem janela, primary = 5 h e secondary = semana. */
function limites(v: unknown): PainelAgente['limites'] | undefined {
  if (!ehObj(v)) return undefined
  const janelas = [v.primary, v.secondary].filter(ehObj)
  const daJanela = (min: number, reserva: unknown): Limite | null =>
    limite(janelas.find((j) => numero(j.window_minutes) === min) ?? (janelas.some((j) => j.window_minutes !== undefined) ? null : reserva))
  return { cincoHoras: daJanela(JANELA_5H_MIN, v.primary), semana: daJanela(JANELA_SEMANA_MIN, v.secondary) }
}

function contexto(info: unknown): PainelAgente['contexto'] | undefined {
  if (!ehObj(info) || !ehObj(info.last_token_usage)) return undefined
  const tamanho = numero(info.model_context_window)
  const tokens = numero(info.last_token_usage.input_tokens)
  if (!tamanho || tokens === undefined) return undefined
  return { usado: porcento((tokens / tamanho) * 100), tamanho, tokens }
}

const esforco = (v: unknown): EsforcoCodex | null =>
  (ESFORCOS_CODEX as readonly unknown[]).includes(v) ? (v as EsforcoCodex) : null

function modeloEEsforco(modelo: unknown, esf: unknown): LidoDoCodex['painel'] | undefined {
  const id = texto(modelo)
  return id ? { modelo: { id, nome: id }, esforco: esforco(esf) } : undefined
}

const comEstado = (aviso: AvisoAgente, seEstiver?: LidoDoGancho['seEstiver']): LidoDoCodex => ({
  estado: seEstiver ? { aviso, seEstiver } : { aviso },
})

function doEvento(p: Obj): LidoDoCodex {
  switch (p.type) {
    case 'task_started':
      return comEstado({ estado: 'trabalhando' })
    case 'task_complete': {
      const mensagem = limpar(p.last_agent_message)
      return comEstado(mensagem ? { estado: 'terminou', mensagem } : { estado: 'terminou' })
    }
    // Esc no meio do turno: volta a parado
    case 'turn_aborted':
      return comEstado({ estado: 'parado' })
    case 'token_count': {
      const painel: LidoDoCodex['painel'] = {}
      const ctx = contexto(p.info)
      const lim = limites(p.rate_limits)
      if (ctx) painel.contexto = ctx
      if (lim) painel.limites = lim
      return Object.keys(painel).length > 0 ? { painel } : {}
    }
    case 'thread_settings_applied': {
      const t = ehObj(p.thread_settings) ? p.thread_settings : {}
      const modo = ehObj(t.collaboration_mode) && ehObj(t.collaboration_mode.settings) ? t.collaboration_mode.settings : {}
      const painel = modeloEEsforco(t.model ?? modo.model, modo.reasoning_effort ?? t.reasoning_effort)
      return painel ? { painel } : {}
    }
    default:
      return {}
  }
}

/** A primeira linha: a conversa do quadro, ou a de um subagente (o revisor). */
function daSessao(p: Obj): LidoDoCodex {
  if (ehObj(p.source) && 'subagent' in p.source) return { subagente: { pai: texto(p.parent_thread_id) ?? null } }
  const id = texto(p.id)
  const cwd = texto(p.cwd)
  return id && cwd ? { sessao: { id, cwd } } : {}
}

/** Uma linha do arquivo da conversa -> o que muda; linha quebrada ou desconhecida -> {}. */
export function lerLinhaCodex(linha: string): LidoDoCodex {
  let o: unknown
  try {
    o = JSON.parse(linha)
  } catch {
    return {}
  }
  if (ehObj(o) && o.type === 'compacted') return { compactou: true }
  if (!ehObj(o) || !ehObj(o.payload)) return {}
  const p = o.payload
  if (o.type === 'session_meta') return daSessao(p)
  if (o.type === 'turn_context') {
    const painel = modeloEEsforco(p.model, p.effort ?? p.reasoning_effort)
    return painel ? { painel } : {}
  }
  if (o.type === 'event_msg') return doEvento(p)
  return {}
}
