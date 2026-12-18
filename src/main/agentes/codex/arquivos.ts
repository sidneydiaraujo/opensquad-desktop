// Onde o Codex guarda cada conversa (T48.4, D101): <CODEX_HOME>\sessions\AAAA\MM\DD\rollout-<hora>-<id>.jsonl, com a
// pasta do dia na hora local. So leitura: o Mãozinha lista pastas e le arquivos de conversa, nunca o auth.json. Puro.
import { join } from 'node:path'
import { lerLinhaCodex } from './eventos'

const NOME = /^rollout-.+-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl$/i
const DIA_MS = 24 * 60 * 60_000

/** "rollout-2026-12-15T14-48-12-<id>.jsonl" -> o id; outro nome -> null. */
export function idDoArquivo(nome: string): string | null {
  return NOME.exec(nome)?.[1]?.toLowerCase() ?? null
}

const dois = (n: number): string => String(n).padStart(2, '0')

/** As pastas de hoje e de ontem (hora local): conversa aberta perto da meia-noite cai na de ontem. */
export function pastasRecentes(home: string, agora: number): string[] {
  return [agora, agora - DIA_MS].map((t) => {
    const d = new Date(t)
    return join(home, 'sessions', String(d.getFullYear()), dois(d.getMonth() + 1), dois(d.getDate()))
  })
}

/** Mesma pasta no Windows: sem diferenca de maiuscula, barra ou barra no fim. */
export function mesmaPasta(a: string, b: string): boolean {
  const normal = (p: string): string => p.replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase()
  return normal(a) === normal(b)
}

export interface ListarPastas {
  listar(pasta: string): string[] // pasta que nao existe -> []
}

/**
 * O arquivo da conversa `id` na conta (para o `codex resume`): procura do dia mais novo para o mais velho. O Codex
 * da a pasta do dia pela hora local; uma conversa retomada continua no arquivo de quando nasceu.
 */
export function acharArquivoDaSessao(home: string, id: string, disco: ListarPastas): string | null {
  const raiz = join(home, 'sessions')
  const desc = (lista: string[]): string[] => lista.filter((n) => /^\d+$/.test(n)).sort().reverse()
  for (const ano of desc(disco.listar(raiz)))
    for (const mes of desc(disco.listar(join(raiz, ano))))
      for (const dia of desc(disco.listar(join(raiz, ano, mes)))) {
        const pasta = join(raiz, ano, mes, dia)
        const nome = disco.listar(pasta).find((n) => idDoArquivo(n) === id.toLowerCase())
        if (nome) return join(pasta, nome)
      }
  return null
}

export interface LerArquivo {
  ler(arquivo: string, inicio: number, fim: number): Buffer
}

/** A primeira linha (session_meta) leva as instrucoes base inteiras: pode passar de 64 KB. */
const PRIMEIRA_LINHA = [64 * 1024, 2 * 1024 * 1024]
const NOVA_LINHA = 10

/** A primeira linha do arquivo; null se ainda nao terminou de ser escrita (ou passou de 2 MB). */
export function primeiraLinha(disco: LerArquivo, arquivo: string): string | null {
  for (const n of PRIMEIRA_LINHA) {
    const buf = disco.ler(arquivo, 0, n)
    const fim = buf.indexOf(NOVA_LINHA)
    if (fim >= 0) return buf.subarray(0, fim).toString('utf8')
    if (buf.length < n) return null
  }
  return null
}

/**
 * A conversa que o `codex resume` deve abrir para o id guardado no quadro: ela mesma; ou, se o id for de um subagente
 * (o revisor, guardado por engano antes da 0.5.9), a conversa que o chamou. null = nao existe mais.
 */
export function conversaPrincipal(home: string, id: string, disco: ListarPastas & LerArquivo): string | null {
  const arquivo = acharArquivoDaSessao(home, id, disco)
  if (!arquivo) return null
  const linha = primeiraLinha(disco, arquivo)
  const pai = linha === null ? undefined : lerLinhaCodex(linha).subagente?.pai
  if (pai === undefined) return id
  return pai !== null && acharArquivoDaSessao(home, pai, disco) ? pai.toLowerCase() : null
}
