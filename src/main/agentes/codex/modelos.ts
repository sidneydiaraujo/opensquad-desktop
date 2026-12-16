// Os modelos que a conta Codex oferece (T48.7). O proprio Codex guarda a lista em `<CODEX_HOME>/models_cache.json`
// (Codex 0.175). O Mãozinha so le, e so o nome e os niveis de esforco de cada modelo: o arquivo tambem traz a
// identidade da conta e as instrucoes de cada modelo, que nao saem daqui. Nunca escreve na pasta da conta.
import { join } from 'node:path'
import { ESFORCOS_CODEX, FORMATO_MODELO_CODEX, type EsforcoCodex, type ModeloCodex } from '../../../shared/model'

export const ARQUIVO_MODELOS = 'models_cache.json'
/** O arquivo de hoje tem ~650 KB; acima disso e outra coisa e nao vale ler. */
export const TETO_MODELOS = 8 * 1024 * 1024

const objeto = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null

const ehEsforco = (v: unknown): v is EsforcoCodex => (ESFORCOS_CODEX as readonly unknown[]).includes(v)

function niveis(lista: unknown): EsforcoCodex[] {
  if (!Array.isArray(lista)) return []
  return lista.map((n) => objeto(n)?.effort).filter(ehEsforco)
}

/** Um modelo da lista; null se for escondido, sem nome valido ou sem nivel conhecido. */
function modeloDaLista(item: unknown): (ModeloCodex & { ordem: number }) | null {
  const m = objeto(item)
  if (!m || m.visibility !== 'list' || typeof m.slug !== 'string' || !FORMATO_MODELO_CODEX.test(m.slug)) return null
  const esforcos = niveis(m.supported_reasoning_levels)
  if (esforcos.length === 0) return null
  const nome = typeof m.display_name === 'string' && m.display_name.trim() ? m.display_name.trim().slice(0, 60) : m.slug
  const padrao = ehEsforco(m.default_reasoning_level) ? m.default_reasoning_level : null
  return { id: m.slug, nome, esforcos, padrao, ordem: typeof m.priority === 'number' ? m.priority : Number.MAX_SAFE_INTEGER }
}

/** Le o texto do models_cache.json: os modelos visiveis, na ordem que o Codex mostra. Arquivo quebrado = lista vazia. */
export function lerModelos(texto: string): ModeloCodex[] {
  let dado: unknown
  try {
    dado = JSON.parse(texto)
  } catch {
    return []
  }
  const lista = objeto(dado)?.models
  if (!Array.isArray(lista)) return []
  const vistos = new Set<string>()
  return lista
    .map(modeloDaLista)
    .filter((m): m is ModeloCodex & { ordem: number } => m !== null)
    .sort((a, b) => a.ordem - b.ordem)
    .filter((m) => !vistos.has(m.id) && vistos.add(m.id))
    .map(({ ordem: _ordem, ...m }) => m)
}

export interface DiscoModelos {
  /** Data de mudanca (ms) e tamanho do arquivo; null se nao existe. */
  estado(caminho: string): { mudou: number; tamanho: number } | null
  ler(caminho: string): string
}

/** Le a lista de cada conta uma vez e de novo so quando o Codex reescreve o arquivo. */
export class ModelosCodex {
  private readonly guardados = new Map<string, { mudou: number; modelos: ModeloCodex[] }>()

  constructor(private readonly disco: DiscoModelos) {}

  daConta(home: string): ModeloCodex[] {
    const caminho = join(home, ARQUIVO_MODELOS)
    try {
      const estado = this.disco.estado(caminho)
      if (!estado || estado.tamanho > TETO_MODELOS) return []
      const guardado = this.guardados.get(caminho)
      if (guardado && guardado.mudou === estado.mudou) return guardado.modelos
      const modelos = lerModelos(this.disco.ler(caminho))
      this.guardados.set(caminho, { mudou: estado.mudou, modelos })
      return modelos
    } catch {
      return []
    }
  }
}
