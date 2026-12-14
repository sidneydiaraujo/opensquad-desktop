import { describe, expect, it } from 'vitest'
import type { CardVivo, PainelKanban } from '../../../shared/ipcKanban'
import { anotarVistos, chipDoEstado, fimPercebido, montarDados, subtituloDaEtiqueta, type OpcoesDados } from './dados'
import type { AlertaKanban } from './modelo'

const T0 = 1_700_000_000_000
const card = (num: number, nome: string, extra: Partial<CardVivo> = {}): CardVivo => ({
  num,
  nome,
  tarefa: `tarefa ${num}`,
  etapa: 2,
  nasceu: T0 + num,
  etapas: [],
  ...extra,
})
const painel = (extra: Partial<PainelKanban> = {}): PainelKanban => ({
  chave: 'k',
  ligado: true,
  terminais: [{ quadroId: 'q1', nome: 'Claude 51' }],
  ativos: [],
  concluidos: [],
  ...extra,
})
const opcoes = (extra: Partial<OpcoesDados> = {}): OpcoesDados => ({
  escopo: 'este',
  modo: 'normal',
  alertas: [],
  agora: T0 + 60_000,
  ...extra,
})
const feito = (num: number, fim: number, nome = 'Claude 51'): CardVivo => card(num, nome, { etapa: 6, fim })

describe('montarDados: os tickets na tela', () => {
  it('ativos viram tickets na etapa deles; o concluido de antes nao aparece (so conta no selo)', () => {
    const d = montarDados(painel({ ativos: [card(1, 'Claude 51'), card(2, 'Claude 51', { etapa: 4 })], concluidos: [feito(0, T0)] }), opcoes())
    expect(d.tickets.map((x) => [x.card.num, x.etapa, x.fase])).toEqual([
      [1, 2, 'ativo'],
      [2, 4, 'ativo'],
    ])
    expect(d.concluidos).toHaveLength(1)
    expect(d.focoNum).toBe(2) // o que se mexeu por ultimo
  })

  it('o que acabou de concluir fica no lugar (feito) e depois voa para a pilha', () => {
    const p = painel({ concluidos: [feito(7, T0 + 59_000)] })
    const antes = montarDados(p, opcoes({ agora: T0 + 60_000 }))
    expect(antes.tickets[0]).toMatchObject({ etapa: 6, fase: 'feito' })
    expect(antes.entradas[0]?.pilha).toBe(false)
    const voando = montarDados(p, opcoes({ agora: T0 + 62_500 }))
    expect(voando.tickets[0]?.fase).toBe('pilha')
    expect(voando.entradas[0]?.pilha).toBe(true)
    expect(voando.focoNum).toBeNull()
    const fora = montarDados(p, opcoes({ agora: T0 + 64_000 }))
    expect(fora.tickets).toEqual([])
    expect(fora.concluidos).toHaveLength(1) // continua no selo e na lista
  })

  it('maximizado: a coluna Concluido guarda os 2 mais recentes e nunca voa para a pilha', () => {
    const p = painel({ concluidos: [feito(1, T0 + 1000), feito(2, T0 + 3000), feito(3, T0 + 2000)] })
    const d = montarDados(p, opcoes({ modo: 'max' }))
    expect(d.tickets.map((x) => x.card.num)).toEqual([2, 3])
    expect(d.entradas.every((e) => !e.pilha)).toBe(true)
    expect(d.concluidos.map((c) => c.num)).toEqual([2, 3, 1]) // mais recente primeiro
  })

  it('selo e lista contam os mesmos concluidos (os do escopo)', () => {
    const p = painel({ concluidos: [feito(1, T0), feito(2, T0, 'Outro')] })
    expect(montarDados(p, opcoes()).concluidos.map((c) => c.num)).toEqual([1])
    expect(montarDados(p, opcoes({ escopo: 'todo' })).concluidos).toHaveLength(2)
  })

  it('o alerta vai para o card certo e o chip passa a dizer que pede permissao', () => {
    const alerta: AlertaKanban = { quadroId: 'q1', num: 2, motivo: 'permissao', texto: 'Pede permissão · rodar a suíte' }
    const d = montarDados(painel({ ativos: [card(1, 'Claude 51'), card(2, 'Claude 51', { etapa: 3 })] }), opcoes({ alertas: [alerta] }))
    expect(d.tickets.map((x) => x.alerta?.num ?? null)).toEqual([null, 2])
    expect(d.entradas[1]?.alerta).toBe(true)
    expect(d.alertas).toBe(1)
    expect(chipDoEstado(d, true)).toEqual({ classe: 'esp', icone: 'sino', texto: '1 pede permissão' })
  })

  it('varios terminais so quando ha mais de um agente no escopo; cada card leva a cor do dele', () => {
    const p = painel({
      terminais: [
        { quadroId: 'q1', nome: 'Claude 51' },
        { quadroId: 'q2', nome: 'Claude 52' },
      ],
      ativos: [card(1, 'Claude 52'), card(2, 'Claude 51')],
    })
    const d = montarDados(p, opcoes())
    expect(d.varios).toBe(true)
    expect(d.tickets.map((x) => x.agente)).toEqual([1, 0])
    expect(montarDados(painel({ ativos: [card(1, 'Claude 51')] }), opcoes()).varios).toBe(false)
  })
})

describe('chip de estado e subtitulo', () => {
  it('o que mais precisa do Sidney primeiro: bloqueio, depois trabalho, fila, tudo em dia', () => {
    const base = painel({ ativos: [card(1, 'Claude 51', { etapa: 4 }), card(2, 'Claude 51')] })
    expect(chipDoEstado(montarDados(base, opcoes()), true)).toEqual({ classe: 'perigo', icone: 'parar', texto: '1 bloqueado' })
    const andando = painel({ ativos: [card(1, 'Claude 51'), card(2, 'Claude 51', { etapa: 5 })] })
    expect(chipDoEstado(montarDados(andando, opcoes()), true)).toMatchObject({ classe: 'trab', texto: '2 em andamento' })
    const fila = painel({ ativos: [card(1, 'Claude 51', { etapa: 0 })] })
    expect(chipDoEstado(montarDados(fila, opcoes()), true).texto).toBe('na fila')
    expect(chipDoEstado(montarDados(painel(), opcoes()), true).texto).toBe('nenhum card')
    expect(chipDoEstado(montarDados(painel({ concluidos: [feito(1, T0)] }), opcoes()), true).texto).toBe('tudo em dia')
  })

  it('kanban desligado: o chip diz desligado', () => {
    expect(chipDoEstado(montarDados(painel(), opcoes()), false)).toMatchObject({ classe: 'dorme', texto: 'desligado' })
  })

  it('subtitulo: cards e terminais, no singular quando e um', () => {
    expect(subtituloDaEtiqueta(montarDados(painel({ ativos: [card(1, 'Claude 51')] }), opcoes()))).toBe('1 card · 1 terminal')
    expect(subtituloDaEtiqueta(montarDados(painel(), opcoes()))).toBe('0 cards · 1 terminal')
  })
})

describe('o relogio do ticket concluido', () => {
  it('conta os 3 s de FEITO a partir de quando a tela soube, nao de quando o agente escreveu', () => {
    const c = feito(1, T0 + 59_000) // o agente concluiu ha 1 s, mas o aviso demorou
    const vistos = new Map<number, number>()
    anotarVistos([c], vistos, T0 + 60_500)
    expect(vistos.get(1)).toBe(T0 + 60_500)
    expect(fimPercebido(c, vistos)).toBe(T0 + 60_500)
    const p = painel({ concluidos: [c] })
    // 62,9 s: pelo relogio do agente ja passou dos 3 s, pelo da tela ainda nao
    expect(montarDados(p, opcoes({ agora: T0 + 62_900 })).tickets[0]?.fase).toBe('pilha')
    expect(montarDados(p, opcoes({ agora: T0 + 62_900, vistos })).tickets[0]?.fase).toBe('feito')
  })

  it('concluido antigo (carga inicial) nunca ganha a festa e sai do que a tela lembra', () => {
    const antigo = feito(2, T0 - 3_600_000)
    const vistos = new Map<number, number>([[9, T0]])
    anotarVistos([antigo], vistos, T0 + 60_000)
    expect(vistos.size).toBe(0)
    expect(fimPercebido(antigo, vistos)).toBe(T0 - 3_600_000)
    expect(fimPercebido(card(3, 'A'), vistos)).toBeUndefined()
  })
})
