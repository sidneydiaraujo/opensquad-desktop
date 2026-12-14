import { describe, expect, it } from 'vitest'
import type { CardVivo, PainelKanban } from '../../../shared/ipcKanban'
import {
  agentesDoEscopo,
  alertasDoPainel,
  ativosDoEscopo,
  cardDoAlerta,
  concluidosDoEscopo,
  corDoAgente,
  faseDoConcluido,
  fmt,
  fmtLongo,
  horaDoRelogio,
  iconeDaSkill,
  indiceDoAgente,
  linhaDoTicket,
  skillCurta,
  temposPorEtapa,
  terceiraLinha,
  totalDoCard,
} from './modelo'

const T0 = 1_700_000_000_000
const card = (num: number, nome: string, extra: Partial<CardVivo> = {}): CardVivo => ({
  num,
  nome,
  tarefa: `tarefa ${num}`,
  etapa: 2,
  nasceu: T0,
  etapas: [],
  ...extra,
})
const painel = (extra: Partial<PainelKanban> = {}): PainelKanban => ({
  chave: 'abc',
  ligado: true,
  terminais: [
    { quadroId: 'q1', nome: 'Claude 51' },
    { quadroId: 'q2', nome: 'Claude 52' },
  ],
  ativos: [],
  concluidos: [],
  ...extra,
})

describe('quem aparece na etiqueta (D97, item 4)', () => {
  const p = painel({
    ativos: [card(1, 'Claude 51'), card(2, 'claude  52'), card(3, 'Codex 3')],
    concluidos: [card(0, 'Claude 51', { etapa: 6, fim: T0 }), card(9, 'Outro', { etapa: 6, fim: T0 })],
  })

  it('por padrao so os deste terminal e dos ligados (sem diferenciar maiuscula nem espaco)', () => {
    expect(ativosDoEscopo(p, 'este').map((c) => c.num)).toEqual([1, 2])
    expect(concluidosDoEscopo(p, 'este').map((c) => c.num)).toEqual([0])
  })

  it('"Projeto todo" mostra todos os cards do arquivo', () => {
    expect(ativosDoEscopo(p, 'todo').map((c) => c.num)).toEqual([1, 2, 3])
    expect(concluidosDoEscopo(p, 'todo').map((c) => c.num)).toEqual([0, 9])
  })

  it('agentes: os terminais primeiro, e no projeto todo os nomes que so aparecem nos cards', () => {
    expect(agentesDoEscopo(p, 'este')).toEqual(['Claude 51', 'Claude 52'])
    expect(agentesDoEscopo(p, 'todo')).toEqual(['Claude 51', 'Claude 52', 'Codex 3', 'Outro'])
  })

  it('cor do avatar: --time-1 a --time-5, dando a volta; nome desconhecido cai no primeiro', () => {
    expect(corDoAgente(0)).toBe('--time-1')
    expect(corDoAgente(4)).toBe('--time-5')
    expect(corDoAgente(5)).toBe('--time-1')
    expect(indiceDoAgente(['A', 'B'], ' b ')).toBe(1)
    expect(indiceDoAgente(['A', 'B'], 'Z')).toBe(0)
  })
})

describe('alerta de permissao e pergunta (D97, item 5)', () => {
  const p = painel({
    ativos: [
      card(1, 'Claude 51', { etapa: 2, nasceu: T0 }),
      card(2, 'Claude 51', { etapa: 3, nasceu: T0 + 1000 }),
      card(3, 'Claude 51', { etapa: 0, nasceu: T0 + 9000 }),
      card(4, 'Claude 52', { etapa: 1 }),
    ],
  })

  it('o card ativo mais recente do terminal; a fila (Pendente) so vale se nao houver outro', () => {
    expect(cardDoAlerta(p.ativos, 'Claude 51')?.num).toBe(2)
    expect(cardDoAlerta([card(3, 'X', { etapa: 0 })], 'X')?.num).toBe(3)
    expect(cardDoAlerta(p.ativos, 'Ninguem')).toBeNull()
  })

  it('a ultima mudanca de etapa conta como atividade', () => {
    const movido = card(1, 'A', { etapas: [{ etapa: 2, desde: T0 + 50_000 }] })
    expect(cardDoAlerta([movido, card(2, 'A', { nasceu: T0 + 1000 })], 'A')?.num).toBe(1)
  })

  it('so esperando com motivo permissao ou pergunta vira alerta, com a mensagem do Claude', () => {
    const avisos: Record<string, Parameters<typeof alertasDoPainel>[1] extends (id: string) => infer R ? R : never> = {
      q1: { estado: 'esperando', motivo: 'permissao', mensagem: 'rodar a suíte' },
      q2: { estado: 'trabalhando' },
    }
    const alertas = alertasDoPainel(p, (id) => avisos[id])
    expect(alertas).toEqual([{ quadroId: 'q1', num: 2, motivo: 'permissao', texto: 'Pede permissão · rodar a suíte' }])
  })

  it('pergunta tambem; login e esperando sem motivo nao; sem card ativo nao ha alerta', () => {
    const q = alertasDoPainel(p, (id) =>
      id === 'q1' ? { estado: 'esperando', motivo: 'pergunta' } : { estado: 'esperando', motivo: 'login' },
    )
    expect(q).toEqual([{ quadroId: 'q1', num: 2, motivo: 'pergunta', texto: 'Pergunta para você' }])
    const vazio = alertasDoPainel(painel(), () => ({ estado: 'esperando', motivo: 'permissao' }))
    expect(vazio).toEqual([])
  })
})

describe('tempo por etapa (lista de concluidos)', () => {
  const s = (n: number): number => T0 + n * 1000
  const feito = card(5, 'A', {
    etapa: 6,
    fim: s(300),
    etapas: [
      { etapa: 0, desde: s(0) },
      { etapa: 1, desde: s(38) },
      { etapa: 2, desde: s(78) },
      { etapa: 4, desde: s(150) },
      { etapa: 2, desde: s(200) },
      { etapa: 6, desde: s(300) },
    ],
  })

  it('soma os segundos de cada etapa, inclusive as que voltou a visitar, e ignora a de Concluido', () => {
    expect(temposPorEtapa(feito, s(999))).toEqual([38, 40, 72 + 100, 0, 50, 0])
  })

  it('o total e a soma; sem etapas o tempo e desconhecido (null)', () => {
    expect(totalDoCard(feito, s(999))).toBe(300)
    expect(totalDoCard(card(6, 'A', { etapa: 6, fim: s(10) }), s(999))).toBeNull()
  })

  it('a ultima etapa ainda aberta conta ate agora', () => {
    const andando = card(7, 'A', { etapas: [{ etapa: 2, desde: s(10) }] })
    expect(temposPorEtapa(andando, s(70))[2]).toBe(60)
  })
})

describe('formatos', () => {
  it('cronometro e tempo por extenso', () => {
    expect(fmt(7)).toBe('0:07')
    expect(fmt(187)).toBe('3:07')
    expect(fmt(3725)).toBe('1:02:05')
    expect(fmt(-4)).toBe('0:00')
    expect(fmtLongo(232)).toBe('3 min 52 s')
    expect(fmtLongo(3900)).toBe('1 h 05 min')
  })

  it('hora do relogio local em dois digitos', () => {
    expect(horaDoRelogio(new Date(2026, 11, 14, 9, 5).getTime())).toBe('09:05')
  })

  it('concluido fica 3 s no lugar, voa 1,2 s para a pilha e some', () => {
    expect(faseDoConcluido(T0, T0 + 2999)).toBe('feito')
    expect(faseDoConcluido(T0, T0 + 3000)).toBe('pilha')
    expect(faseDoConcluido(T0, T0 + 4199)).toBe('pilha')
    expect(faseDoConcluido(T0, T0 + 4200)).toBe('fora')
    expect(faseDoConcluido(undefined, T0)).toBe('fora')
  })
})

describe('textos do ticket', () => {
  it('skill curta e icone: sem skill (ou desconhecida) o agente faz sozinho, com o robo', () => {
    expect(skillCurta('ux-ui-designer')).toBe('ux-ui')
    expect(skillCurta('minha-skill')).toBe('minha-skill')
    expect(iconeDaSkill('ux-ui-designer')).toBe('paleta')
    expect(iconeDaSkill('security-reviewer')).toBe('escudo')
    expect(iconeDaSkill('dev-product-builder')).toBe('robo')
    expect(iconeDaSkill(undefined)).toBe('robo')
  })

  it('linha "skill . o que faz" usa a etapa em que o ticket ja chegou; sem skill, o nome do agente', () => {
    expect(linhaDoTicket(card(1, 'Claude 51', { skill: 'db-expert' }), 4)).toBe('db · aguardando decisão')
    expect(linhaDoTicket(card(1, 'Claude 51'), 2)).toBe('Claude 51 · executando')
  })

  it('terceira linha: com varios terminais quem faz; com um so, a skill inteira', () => {
    const c = card(1, 'Claude 52', { skill: 'qa-engineer' })
    expect(terceiraLinha(c, true)).toBe('Claude 52 · qa')
    expect(terceiraLinha(c, false)).toBe('qa-engineer')
    expect(terceiraLinha(card(1, 'Claude 52'), false)).toBe('Claude 52')
  })
})
