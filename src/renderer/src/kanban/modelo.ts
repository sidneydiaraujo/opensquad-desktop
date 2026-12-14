// Regras puras da etiqueta do kanban ao vivo (Fatia 47, D97): quem aparece, quem pede atencao, quanto tempo cada
// card ficou em cada etapa e os textos do ticket. Sem React, sem window: tudo aqui tem teste (modelo.test.ts).
import type { AvisoAgente } from '../../../shared/model'
import type { CardVivo, IndiceEtapa, PainelKanban } from '../../../shared/ipcKanban'
import { ETAPA_CONCLUIDO, etapaDe } from './etapas'
import type { NomeIcone } from '../componentes/icones'

export const MODOS = ['min', 'normal', 'max'] as const
export type Modo = (typeof MODOS)[number]
/** "Este terminal" (este e os ligados a ele) ou "Projeto todo" (todos os cards do arquivo). */
export type Escopo = 'este' | 'todo'

/** Depois de concluir, o ticket fica 3 s no lugar (FEITO) e so entao voa para a pilha. */
export const FEITO_MS = 3000
/** O voo para a pilha dura 0,9 s; um respiro a mais e o ticket sai da tela. */
export const VOO_MS = 1200
/** Quantos concluidos ficam na coluna Concluido do maximizado; o resto abre pela lista. */
export const MOSTRA_FEITOS = 2

const normal = (texto: string): string => texto.trim().replace(/\s+/g, ' ').toLowerCase()

/** Cards ainda andando que a etiqueta mostra: so os deste terminal e dos ligados a ele, ou o projeto todo. */
export function ativosDoEscopo(painel: PainelKanban, escopo: Escopo): CardVivo[] {
  return filtrar(painel.ativos, painel, escopo)
}

/** Concluidos da mesma regra: o selo e a lista contam sempre estes (D97, item 9). */
export function concluidosDoEscopo(painel: PainelKanban, escopo: Escopo): CardVivo[] {
  return filtrar(painel.concluidos, painel, escopo)
}

function filtrar(cards: CardVivo[], painel: PainelKanban, escopo: Escopo): CardVivo[] {
  if (escopo === 'todo') return cards
  const nomes = new Set(painel.terminais.map((t) => normal(t.nome)))
  return cards.filter((c) => nomes.has(normal(c.nome)))
}

/**
 * Os agentes do escopo, na ordem das cores: primeiro os terminais do painel, depois (so no "Projeto todo") os nomes
 * que aparecem nos cards mas nao tem terminal. O indice daqui e o da cor `--time-N` do avatar.
 */
export function agentesDoEscopo(painel: PainelKanban, escopo: Escopo): string[] {
  const vistos = new Map<string, string>()
  for (const t of painel.terminais) if (!vistos.has(normal(t.nome))) vistos.set(normal(t.nome), t.nome)
  if (escopo === 'todo') {
    for (const c of [...painel.ativos, ...painel.concluidos]) if (!vistos.has(normal(c.nome))) vistos.set(normal(c.nome), c.nome)
  }
  return [...vistos.values()]
}

export function indiceDoAgente(agentes: string[], nome: string): number {
  const i = agentes.findIndex((a) => normal(a) === normal(nome))
  return i < 0 ? 0 : i
}

/** Cor do avatar do agente: `--time-1` a `--time-5`, dando a volta. */
export const corDoAgente = (indice: number): string => `--time-${(indice % 5) + 1}`

/** A hora do ultimo movimento do card (a mais recente entre o nascimento e a ultima mudanca de etapa). */
export function ultimaAtividade(card: CardVivo): number {
  return Math.max(card.nasceu, ...card.etapas.map((e) => e.desde), card.fim ?? 0)
}

// ---------- alerta (permissao e pergunta) ----------

export interface AlertaKanban {
  /** O terminal que pede (o "Ver no terminal" foca este quadro). */
  quadroId: string
  /** O card que vira alerta: o ativo mais recente daquele terminal. */
  num: number
  motivo: 'permissao' | 'pergunta'
  /** A linha da etiqueta: "Pede permissão · rodar a suíte". */
  texto: string
}

const pedeAgora = (aviso: AvisoAgente | undefined): aviso is AvisoAgente & { motivo: 'permissao' | 'pergunta' } =>
  aviso?.estado === 'esperando' && (aviso.motivo === 'permissao' || aviso.motivo === 'pergunta')

/**
 * O card ativo mais recente do terminal. Cards na fila (Pendente) so valem se nao houver outro: quem pede
 * permissao esta trabalhando em algum card, nao esperando na fila.
 */
export function cardDoAlerta(ativos: CardVivo[], nomeDoTerminal: string): CardVivo | null {
  const meus = ativos.filter((c) => normal(c.nome) === normal(nomeDoTerminal))
  const andando = meus.filter((c) => c.etapa !== 0)
  const lista = andando.length > 0 ? andando : meus
  return lista.reduce<CardVivo | null>((melhor, c) => {
    if (!melhor) return c
    const a = ultimaAtividade(c)
    const b = ultimaAtividade(melhor)
    return a > b || (a === b && c.num > melhor.num) ? c : melhor
  }, null)
}

export function textoDoAlerta(motivo: 'permissao' | 'pergunta', mensagem: string | undefined): string {
  const base = motivo === 'permissao' ? 'Pede permissão' : 'Pergunta para você'
  return mensagem ? `${base} · ${mensagem}` : base
}

/** Um alerta por terminal do painel que esta esperando o Sidney E tem um card ativo para carregar o aviso. */
export function alertasDoPainel(painel: PainelKanban, avisoDe: (quadroId: string) => AvisoAgente | undefined): AlertaKanban[] {
  const saida: AlertaKanban[] = []
  for (const t of painel.terminais) {
    const aviso = avisoDe(t.quadroId)
    if (!pedeAgora(aviso)) continue
    const card = cardDoAlerta(painel.ativos, t.nome)
    if (!card) continue
    saida.push({ quadroId: t.quadroId, num: card.num, motivo: aviso.motivo, texto: textoDoAlerta(aviso.motivo, aviso.mensagem) })
  }
  return saida
}

// ---------- tempo ----------

/** Segundos que o card ficou em cada uma das seis primeiras etapas (a de Concluido nao conta tempo). */
export function temposPorEtapa(card: CardVivo, agora: number): number[] {
  const tempos = [0, 0, 0, 0, 0, 0]
  card.etapas.forEach((passagem, i) => {
    if (passagem.etapa === ETAPA_CONCLUIDO) return
    const saida = card.etapas[i + 1]?.desde ?? card.fim ?? agora
    tempos[passagem.etapa] = (tempos[passagem.etapa] ?? 0) + Math.max(0, (saida - passagem.desde) / 1000)
  })
  return tempos
}

/** Tempo total em segundos; null quando o main nao viu o card andar (etapas vazias: o tempo e desconhecido). */
export function totalDoCard(card: CardVivo, agora: number): number | null {
  if (card.etapas.length === 0) return null
  return temposPorEtapa(card, agora).reduce((a, b) => a + b, 0)
}

const dois = (n: number): string => String(n).padStart(2, '0')

/** Cronometro: 3:07 (ou 1:05:09 depois de uma hora). */
export function fmt(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return h > 0 ? `${h}:${dois(m)}:${dois(s % 60)}` : `${m}:${dois(s % 60)}`
}

/** Tempo por extenso: 3 min 52 s (ou 1 h 05 min). */
export function fmtLongo(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return h > 0 ? `${h} h ${dois(m)} min` : `${m} min ${dois(s % 60)} s`
}

/** Hora do relogio deste PC: 14:25. */
export function horaDoRelogio(ms: number): string {
  const d = new Date(ms)
  return `${dois(d.getHours())}:${dois(d.getMinutes())}`
}

/** Onde o ticket de um concluido esta: no lugar (FEITO), voando para a pilha, ou ja fora da tela. */
export function faseDoConcluido(fim: number | undefined, agora: number): 'feito' | 'pilha' | 'fora' {
  if (fim === undefined) return 'fora'
  const passou = agora - fim
  if (passou < FEITO_MS) return 'feito'
  return passou < FEITO_MS + VOO_MS ? 'pilha' : 'fora'
}

// ---------- textos do ticket ----------

const SKILLS_CURTAS: Record<string, string> = {
  'ux-ui-designer': 'ux-ui',
  'db-expert': 'db',
  'qa-engineer': 'qa',
  'security-reviewer': 'seg',
  'tech-writer': 'docs',
  'devops-engineer': 'devops',
  'system-architect': 'arq',
  'api-designer': 'api',
  'dev-product-builder': 'dev',
}

/** Nome curto da skill para a linha do ticket (ux-ui, db, qa...); o que nao esta na tabela fica como veio. */
export const skillCurta = (skill: string): string => SKILLS_CURTAS[skill] ?? skill

/** O icone do avatar: o da skill; sem skill (ou skill que nao conhecemos) o agente faz sozinho: o robo. */
export function iconeDaSkill(skill: string | undefined): NomeIcone {
  const partes = new Set((skill ?? '').toLowerCase().split(/[^a-z]+/))
  const tem = (...nomes: string[]): boolean => nomes.some((n) => partes.has(n))
  if (tem('ux', 'ui')) return 'paleta'
  if (tem('db', 'database', 'dados')) return 'banco'
  if (tem('qa', 'test', 'tester', 'testes')) return 'frasco'
  if (tem('security', 'seg', 'seguranca')) return 'escudo'
  if (tem('writer', 'docs', 'doc')) return 'arquivo'
  if (tem('devops', 'ops', 'deploy')) return 'commit'
  if (tem('architect', 'arquiteto')) return 'mapa'
  return 'robo'
}

/** "ux-ui · desenhando": a skill (ou o agente) e o que o card esta fazendo na etapa em que ele ja chegou. */
export function linhaDoTicket(card: CardVivo, etapaVisivel: IndiceEtapa): string {
  return `${card.skill ? skillCurta(card.skill) : card.nome} · ${etapaDe(etapaVisivel).faz}`
}

/** Terceira linha (so no maximizado): com varios terminais, quem faz; com um so, o nome inteiro da skill. */
export function terceiraLinha(card: CardVivo, varios: boolean): string {
  if (varios) return `${card.nome} · ${card.skill ? skillCurta(card.skill) : 'sozinho'}`
  return card.skill ?? card.nome
}

