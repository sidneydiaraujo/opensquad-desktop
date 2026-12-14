// A memoria do kanban (Fatia 47, D97): o KANBAN.md so diz onde cada card esta AGORA; o historico lembra o numero do
// ticket, quando nasceu e por quais etapas passou. Puro: o historico antigo, os cards lidos e a hora entram, o novo sai.
import { z } from 'zod'
import type { CardVivo, IndiceEtapa } from '../../shared/ipcKanban'
import type { CardLido } from './cards'
import { ETAPAS } from './kanban'

/** Um registro e exatamente o que a tela recebe. */
export type Registro = CardVivo

export interface Historico {
  /** O proximo numero de ticket: so cresce, nunca reaproveita o de um card que saiu. */
  proximo: number
  registros: Registro[]
}

/** Quantos concluidos o historico guarda alem dos que ainda estao no arquivo. */
export const LIMITE_CONCLUIDOS = 100

const CONCLUIDO = (ETAPAS.length - 1) as IndiceEtapa

const Etapa = z.number().int().min(0).max(6)
const EsquemaRegistro = z.object({
  num: z.number().int().min(1),
  nome: z.string(),
  tarefa: z.string(),
  skill: z.string().optional(),
  motivo: z.string().optional(),
  etapa: Etapa,
  nasceu: z.number(),
  etapas: z.array(z.object({ etapa: Etapa, desde: z.number() })),
  fim: z.number().optional(),
})
const EsquemaHistorico = z.object({ proximo: z.number().int().min(1), registros: z.array(EsquemaRegistro) })

/** O historico que estava no disco; texto ruim, ou fora do formato, vira null (comeca de novo). */
export function lerHistoricoGravado(texto: string): Historico | null {
  try {
    const r = EsquemaHistorico.safeParse(JSON.parse(texto))
    if (!r.success) return null
    // o proximo numero nunca fica abaixo do maior ja usado, mesmo num arquivo mexido na mao
    const maior = r.data.registros.reduce((m, x) => Math.max(m, x.num), 0)
    return { proximo: Math.max(r.data.proximo, maior + 1), registros: r.data.registros as Registro[] }
  } catch {
    return null
  }
}

/** Para comparar: o mesmo nome e a mesma tarefa, sem diferenciar maiuscula nem espaco. */
const norm = (t: string): string => t.toLowerCase().replace(/\s+/g, ' ').trim()
const chave = (nome: string, tarefa: string): string => `${norm(nome)}\u0000${norm(tarefa)}`

/** O registro com o que o card diz agora (texto, skill, motivo) e a etapa, acrescentando a passagem se mudou. */
function aplicar(r: Registro, card: CardLido, agora: number): Registro {
  const novo: Registro = { ...r, nome: card.nome, tarefa: card.tarefa, etapa: card.etapa, etapas: r.etapas }
  delete novo.skill
  delete novo.motivo
  if (card.skill) novo.skill = card.skill
  if (card.motivo) novo.motivo = card.motivo
  if (card.etapa !== r.etapa) {
    novo.etapas = [...r.etapas, { etapa: card.etapa, desde: agora }]
    if (card.etapa === CONCLUIDO) novo.fim = agora
    else delete novo.fim // voltou de Concluido (o agente reabriu o card)
  }
  return novo
}

function nascer(card: CardLido, num: number, agora: number, primeiraLeitura: boolean): Registro {
  const concluido = card.etapa === CONCLUIDO
  const r: Registro = {
    num,
    nome: card.nome,
    tarefa: card.tarefa,
    etapa: card.etapa,
    nasceu: agora,
    // ja estava concluido quando o main comecou a ver: nao se sabe o tempo de cada etapa
    etapas: primeiraLeitura && concluido ? [] : [{ etapa: card.etapa, desde: agora }],
  }
  if (card.skill) r.skill = card.skill
  if (card.motivo) r.motivo = card.motivo
  if (concluido) r.fim = agora
  return r
}

/**
 * O historico depois de ler o arquivo. `antes` null = primeira leitura deste kanban.
 * Cada card do arquivo e o mesmo registro de antes quando tem o mesmo nome e a mesma tarefa; o card que sobrar
 * com o nome de um registro que sobrou e o mesmo card com a tarefa reescrita (pareia na ordem do arquivo).
 * Registro que nao esta mais no arquivo sai, a nao ser que esteja concluido (ate LIMITE_CONCLUIDOS).
 * Um card que saiu de Concluido volta a ser um card novo: o concluido de antes fica como esta.
 */
export function atualizarHistorico(antes: Historico | null, cards: CardLido[], agora: number): Historico {
  const registros = antes?.registros ?? []
  const pareado = new Map<number, number>() // indice do card -> indice do registro
  const usado = new Set<number>()
  const livre = (ri: number): boolean => !usado.has(ri)
  const pareia = (ci: number, ri: number): void => {
    pareado.set(ci, ri)
    usado.add(ri)
  }

  // 1) mesmo texto e mesma etapa (o card parado onde estava; vale tambem para concluido que ficou no arquivo)
  cards.forEach((c, ci) => {
    const ri = registros.findIndex((r, i) => livre(i) && r.etapa === c.etapa && chave(r.nome, r.tarefa) === chave(c.nome, c.tarefa))
    if (ri >= 0) pareia(ci, ri)
  })
  // 2) mesmo texto, etapa diferente: o card andou (so com quem ainda nao concluiu)
  cards.forEach((c, ci) => {
    if (pareado.has(ci)) return
    const ri = registros.findIndex((r, i) => livre(i) && r.fim === undefined && chave(r.nome, r.tarefa) === chave(c.nome, c.tarefa))
    if (ri >= 0) pareia(ci, ri)
  })
  // 3) sobras do mesmo nome: o card mudou de texto
  cards.forEach((c, ci) => {
    if (pareado.has(ci)) return
    const ri = registros.findIndex((r, i) => livre(i) && r.fim === undefined && norm(r.nome) === norm(c.nome))
    if (ri >= 0) pareia(ci, ri)
  })

  const primeira = antes === null
  let proximo = antes?.proximo ?? 1
  const doArquivo: Registro[] = cards.map((c, ci) => {
    const ri = pareado.get(ci)
    const existente = ri === undefined ? undefined : registros[ri]
    return existente ? aplicar(existente, c, agora) : nascer(c, proximo++, agora, primeira)
  })
  // o que nao esta mais no arquivo: so os concluidos continuam
  const concluidosDeFora = registros.filter((r, i) => !usado.has(i) && r.fim !== undefined)

  const todos = [...doArquivo, ...concluidosDeFora]
  // os concluidos que ainda estao no arquivo ficam sempre; os de fora, ate completar o limite (os mais recentes)
  const noArquivo = new Set(doArquivo)
  const recentes = todos.filter((r) => r.fim !== undefined).sort(maisRecente)
  let guardados = 0
  const fora = new Set<Registro>()
  for (const r of recentes) {
    if (noArquivo.has(r) || guardados < LIMITE_CONCLUIDOS) guardados++
    else fora.add(r)
  }
  return { proximo, registros: todos.filter((r) => !fora.has(r)).sort((a, b) => a.num - b.num) }
}

function maisRecente(a: Registro, b: Registro): number {
  return (b.fim ?? 0) - (a.fim ?? 0) || b.num - a.num
}

/**
 * O que a tela recebe: `ativos` = cards no arquivo que nao estao concluidos, em ordem de nascimento;
 * `concluidos` = do mais recente ao mais antigo, ate LIMITE_CONCLUIDOS.
 */
export function painelDoHistorico(h: Historico): { ativos: CardVivo[]; concluidos: CardVivo[] } {
  return {
    ativos: h.registros.filter((r) => r.fim === undefined).sort((a, b) => a.num - b.num),
    concluidos: h.registros.filter((r) => r.fim !== undefined).sort(maisRecente).slice(0, LIMITE_CONCLUIDOS),
  }
}
