import { describe, expect, it } from 'vitest'
import type { CardLido } from './cards'
import { atualizarHistorico, LIMITE_CONCLUIDOS, lerHistoricoGravado, painelDoHistorico, type Historico } from './historico'

const card = (nome: string, tarefa: string, etapa: CardLido['etapa'], extra: Partial<CardLido> = {}): CardLido => ({
  nome,
  tarefa,
  etapa,
  ...extra,
})

describe('atualizarHistorico: primeira leitura', () => {
  it('os cards nascem agora, na etapa em que estao, com numeros em ordem', () => {
    const h = atualizarHistorico(null, [card('Dev', 'a', 2), card('QA', 'b', 0)], 1000)
    expect(h.proximo).toBe(3)
    expect(h.registros).toEqual([
      { num: 1, nome: 'Dev', tarefa: 'a', etapa: 2, nasceu: 1000, etapas: [{ etapa: 2, desde: 1000 }] },
      { num: 2, nome: 'QA', tarefa: 'b', etapa: 0, nasceu: 1000, etapas: [{ etapa: 0, desde: 1000 }] },
    ])
  })

  it('o que ja estava em Concluido entra concluido, sem tempo por etapa', () => {
    const h = atualizarHistorico(null, [card('Dev', 'velho', 6)], 5000)
    expect(h.registros[0]).toMatchObject({ num: 1, etapa: 6, etapas: [], fim: 5000 })
  })

  it('skill e motivo vao junto', () => {
    const h = atualizarHistorico(null, [card('Dev', 'a', 4, { skill: 'qa-engineer', motivo: 'falta chave' })], 1)
    expect(h.registros[0]).toMatchObject({ skill: 'qa-engineer', motivo: 'falta chave' })
  })

  it('arquivo vazio: historico vazio, mas ja nao e primeira leitura', () => {
    const vazio = atualizarHistorico(null, [], 1)
    expect(vazio).toEqual({ proximo: 1, registros: [] })
    // um card que chega direto em Concluido depois disso tem etapas (foi visto)
    const h = atualizarHistorico(vazio, [card('Dev', 'rapido', 6)], 2000)
    expect(h.registros[0]).toMatchObject({ etapas: [{ etapa: 6, desde: 2000 }], fim: 2000 })
  })
})

describe('atualizarHistorico: andamento', () => {
  const inicio = atualizarHistorico(null, [card('Dev', 'Fazer o login', 0)], 1000)

  it('card parado: nada muda', () => {
    expect(atualizarHistorico(inicio, [card('Dev', 'Fazer o login', 0, { hora: '10:00' })], 2000)).toEqual(inicio)
  })

  it('mudou de etapa: acrescenta a passagem e mantem o numero e o nascimento', () => {
    const h = atualizarHistorico(inicio, [card('Dev', 'Fazer o login', 2)], 2000)
    expect(h.registros[0]).toMatchObject({
      num: 1,
      nasceu: 1000,
      etapa: 2,
      etapas: [{ etapa: 0, desde: 1000 }, { etapa: 2, desde: 2000 }],
    })
    expect(h.registros[0]?.fim).toBeUndefined()
  })

  it('maiuscula e espaco nao mudam a identidade', () => {
    const h = atualizarHistorico(inicio, [card('dev', '  fazer  o LOGIN ', 1)], 2000)
    expect(h.registros).toHaveLength(1)
    expect(h.registros[0]).toMatchObject({ num: 1, etapa: 1 })
  })

  it('chegou em Concluido: marca o fim', () => {
    const h = atualizarHistorico(inicio, [card('Dev', 'Fazer o login', 6)], 3000)
    expect(h.registros[0]).toMatchObject({ etapa: 6, fim: 3000 })
    expect(h.registros[0]?.etapas.at(-1)).toEqual({ etapa: 6, desde: 3000 })
  })

  it('skill e motivo acompanham o card e somem quando o agente os tira', () => {
    const a = atualizarHistorico(inicio, [card('Dev', 'Fazer o login', 4, { motivo: 'espera', skill: 'x' })], 2000)
    expect(a.registros[0]).toMatchObject({ motivo: 'espera', skill: 'x' })
    const b = atualizarHistorico(a, [card('Dev', 'Fazer o login', 2)], 3000)
    expect(b.registros[0]?.motivo).toBeUndefined()
    expect(b.registros[0]?.skill).toBeUndefined()
  })

  it('o card que mudou de texto (mesmo nome) segue o mesmo ticket', () => {
    const h = atualizarHistorico(inicio, [card('Dev', 'Fazer o login com Google', 2)], 2000)
    expect(h.registros).toHaveLength(1)
    expect(h.registros[0]).toMatchObject({ num: 1, tarefa: 'Fazer o login com Google', etapa: 2 })
  })

  it('sobras do mesmo nome pareiam na ordem do arquivo', () => {
    const dois = atualizarHistorico(null, [card('Dev', 'a', 0), card('Dev', 'b', 0)], 1000)
    const h = atualizarHistorico(dois, [card('Dev', 'A2', 2), card('Dev', 'B2', 3)], 2000)
    expect(h.registros.map((r) => [r.num, r.tarefa, r.etapa])).toEqual([[1, 'A2', 2], [2, 'B2', 3]])
  })

  it('o mesmo nome com texto igual vence a ordem: quem tem o mesmo texto fica com o proprio ticket', () => {
    const dois = atualizarHistorico(null, [card('Dev', 'a', 0), card('Dev', 'b', 0)], 1000)
    // o "a" some e o "b" continua: o b nao herda o ticket do a
    const h = atualizarHistorico(dois, [card('Dev', 'b', 2)], 2000)
    expect(h.registros.map((r) => [r.num, r.tarefa])).toEqual([[2, 'b']])
  })

  it('card de outro nome que aparece e um ticket novo, com o proximo numero', () => {
    const h = atualizarHistorico(inicio, [card('Dev', 'Fazer o login', 0), card('QA', 'testar', 0)], 2000)
    expect(h.registros.map((r) => [r.num, r.nome])).toEqual([[1, 'Dev'], [2, 'QA']])
    expect(h.proximo).toBe(3)
  })

  it('card que sumiu sem concluir sai; o numero dele nunca volta', () => {
    const dois = atualizarHistorico(inicio, [card('Dev', 'Fazer o login', 0), card('QA', 'testar', 0)], 2000)
    const sem = atualizarHistorico(dois, [card('Dev', 'Fazer o login', 0)], 3000)
    expect(sem.registros.map((r) => r.num)).toEqual([1])
    expect(sem.proximo).toBe(3)
    const novo = atualizarHistorico(sem, [card('Dev', 'Fazer o login', 0), card('QA', 'outro', 0)], 4000)
    expect(novo.registros.map((r) => r.num)).toEqual([1, 3])
  })

  it('card que sai e volta com o mesmo texto depois de limpar o arquivo e um ticket novo', () => {
    const feito = atualizarHistorico(inicio, [card('Dev', 'Fazer o login', 6)], 2000)
    const limpo = atualizarHistorico(feito, [], 3000)
    expect(limpo.registros).toHaveLength(1) // o concluido fica, mesmo sem o md
    const outra = atualizarHistorico(limpo, [card('Dev', 'Fazer o login', 0)], 4000)
    expect(outra.registros.map((r) => [r.num, r.etapa, r.fim === undefined])).toEqual([[1, 6, false], [2, 0, true]])
  })

  it('concluido que continua no arquivo nao vira ticket novo a cada leitura', () => {
    let h = atualizarHistorico(null, [card('Dev', 'a', 6), card('Dev', 'a', 0)], 1000)
    h = atualizarHistorico(h, [card('Dev', 'a', 6), card('Dev', 'a', 2)], 2000)
    h = atualizarHistorico(h, [card('Dev', 'a', 6), card('Dev', 'a', 6)], 3000)
    expect(h.registros.map((r) => [r.num, r.etapa, r.fim])).toEqual([[1, 6, 1000], [2, 6, 3000]])
  })

  it('nao altera o historico que recebeu', () => {
    const copia = JSON.parse(JSON.stringify(inicio)) as Historico
    atualizarHistorico(inicio, [card('Dev', 'Fazer o login', 6, { skill: 'x' })], 2000)
    expect(inicio).toEqual(copia)
  })
})

describe('atualizarHistorico: limite de concluidos', () => {
  it('guarda so os 100 mais recentes que sairam do arquivo', () => {
    let h = atualizarHistorico(null, [], 0)
    for (let i = 1; i <= 120; i++) h = atualizarHistorico(h, [card('Dev', `t${i}`, 6)], i * 10)
    h = atualizarHistorico(h, [], 5000) // limpam o arquivo
    expect(h.registros).toHaveLength(LIMITE_CONCLUIDOS)
    expect(Math.min(...h.registros.map((r) => r.num))).toBe(21)
    expect(h.proximo).toBe(121)
  })

  it('os concluidos que ainda estao no arquivo nao saem do historico', () => {
    const cards = Array.from({ length: 105 }, (_, i) => card('Dev', `t${i}`, 6))
    let h = atualizarHistorico(null, cards, 100)
    h = atualizarHistorico(h, cards, 200)
    expect(h.registros).toHaveLength(105)
    expect(painelDoHistorico(h).concluidos).toHaveLength(LIMITE_CONCLUIDOS)
  })
})

describe('painelDoHistorico', () => {
  it('ativos em ordem de nascimento; concluidos do mais recente para o mais antigo', () => {
    let h = atualizarHistorico(null, [card('A', '1', 0)], 100)
    h = atualizarHistorico(h, [card('A', '1', 6), card('B', '2', 0), card('C', '3', 2)], 200)
    h = atualizarHistorico(h, [card('A', '1', 6), card('B', '2', 6), card('C', '3', 2)], 300)
    const p = painelDoHistorico(h)
    expect(p.ativos.map((c) => c.num)).toEqual([3])
    expect(p.concluidos.map((c) => c.num)).toEqual([2, 1])
  })
})

describe('lerHistoricoGravado', () => {
  it('le o que gravou', () => {
    const h = atualizarHistorico(null, [card('Dev', 'a', 2)], 1000)
    expect(lerHistoricoGravado(JSON.stringify(h))).toEqual(h)
  })
  it('lixo, formato errado ou etapa fora da faixa: null', () => {
    expect(lerHistoricoGravado('{nao e json')).toBeNull()
    expect(lerHistoricoGravado('{"proximo":1}')).toBeNull()
    const ruim = { proximo: 2, registros: [{ num: 1, nome: 'a', tarefa: 'b', etapa: 9, nasceu: 1, etapas: [] }] }
    expect(lerHistoricoGravado(JSON.stringify(ruim))).toBeNull()
  })
  it('o proximo numero nunca fica abaixo do maior usado', () => {
    const h = { proximo: 1, registros: [{ num: 7, nome: 'a', tarefa: 'b', etapa: 0, nasceu: 1, etapas: [] }] }
    expect(lerHistoricoGravado(JSON.stringify(h))?.proximo).toBe(8)
  })
})
