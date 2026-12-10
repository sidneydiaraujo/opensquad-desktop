import { describe, expect, it } from 'vitest'
import type { AvisoAgente, Ligacao, Quadro, UsoConta } from '../../../shared/model'
import { aplicarAviso, marcarVisto, type MapaAtencao } from '../lousa/atencao'
import {
  avisosDaAtencao,
  avisosDoUso,
  deveAvisar,
  JANELA_JUNTAR_MS,
  JANELA_NOVO_MS,
  juntar,
  listaDeNomes,
  MAX_NA_TELA,
  naTela,
  todosOsAvisos,
  type Aviso,
} from './listaDeAvisos'

const quadro = (id: string, papel?: string): Quadro => ({
  id,
  repoId: 'app',
  perfilId: 'p',
  tipo: 'agente',
  titulo: `Claude ${id}`,
  caixa: { x: 0, y: 0, largura: 640, altura: 420 },
  ...(papel ? { papel } : {}),
})

const mapaDe = (...itens: Array<[string, AvisoAgente, number]>): MapaAtencao =>
  itens.reduce<MapaAtencao>((m, [id, aviso, quando]) => aplicarAviso(m, id, aviso, quando), new Map())

const aviso = (id: string, tipo: Aviso['tipo'], quando: number, extra: Partial<Aviso> = {}): Aviso => ({
  id,
  tipo,
  nome: id,
  titulo: `${id} fez algo`,
  texto: 'texto',
  quando,
  ...extra,
})

describe('avisosDaAtencao: o titulo e o texto', () => {
  const quadros = [quadro('a', 'Designer B'), quadro('b'), quadro('c', 'Arquiteto'), quadro('d')]

  it('pergunta e permissao usam o papel do quadro; sem papel, o titulo', () => {
    const mapa = mapaDe(
      ['a', { estado: 'esperando', motivo: 'pergunta', mensagem: 'Posso sobrescrever o arquivo?' }, 100],
      ['b', { estado: 'esperando', motivo: 'permissao' }, 200],
    )
    const lista = avisosDaAtencao(mapa, quadros)
    expect(lista.map((a) => a.titulo)).toEqual(['Claude b pede permissão', 'Designer B pergunta'])
    expect(lista[1]?.texto).toBe('Posso sobrescrever o arquivo?')
    expect(lista[0]?.tipo).toBe('pergunta')
    expect(lista[1]?.quadroId).toBe('a')
  })

  it('num time, o terminou de um membro nao avisa; o do lider e a pergunta do membro avisam', () => {
    const mapa = mapaDe(
      ['a', { estado: 'terminou' }, 100],
      ['c', { estado: 'terminou' }, 200],
      ['b', { estado: 'esperando', motivo: 'pergunta' }, 300],
    )
    const ligacoes = [{ id: 'l1', de: 'a', para: 'c' }, { id: 'l2', de: 'a', para: 'b' }] as unknown as Ligacao[]
    expect(avisosDaAtencao(mapa, quadros, ligacoes).map((x) => x.quadroId)).toEqual(['b', 'a'])
  })

  it('o lider que terminou nao avisa enquanto alguem do time trabalha', () => {
    const mapa = mapaDe(['a', { estado: 'terminou' }, 100], ['c', { estado: 'trabalhando' }, 200])
    const ligacoes = [{ id: 'l1', de: 'a', para: 'c' }] as unknown as Ligacao[]
    expect(avisosDaAtencao(mapa, quadros, ligacoes)).toEqual([])
  })

  it('terminou e erro', () => {
    const mapa = mapaDe(
      ['c', { estado: 'terminou', mensagem: 'Relatório em viabilidade.md' }, 100],
      ['d', { estado: 'erro' }, 200],
    )
    const lista = avisosDaAtencao(mapa, quadros)
    expect(lista.map((a) => [a.tipo, a.titulo])).toEqual([
      ['erro', 'Claude d deu erro'],
      ['terminou', 'Arquiteto terminou'],
    ])
    expect(lista[1]?.texto).toBe('Relatório em viabilidade.md')
  })

  it('o id leva quadro, estado e quando; do mais novo ao mais antigo', () => {
    const mapa = mapaDe(['a', { estado: 'terminou' }, 100], ['c', { estado: 'terminou' }, 300], ['b', { estado: 'terminou' }, 200])
    const lista = avisosDaAtencao(mapa, quadros)
    expect(lista.map((a) => a.id)).toEqual(['quadro:c:terminou:300', 'quadro:b:terminou:200', 'quadro:a:terminou:100'])
  })

  it('so chama quem ainda nao foi visto e quem esta numa das tres situacoes', () => {
    const visto = marcarVisto(mapaDe(['a', { estado: 'terminou' }, 100]), 'a')
    expect(avisosDaAtencao(visto, quadros)).toEqual([])
    const trabalhando = mapaDe(['a', { estado: 'trabalhando' }, 100], ['b', { estado: 'parado' }, 100])
    expect(avisosDaAtencao(trabalhando, quadros)).toEqual([])
  })

  it('ignora o aviso de um quadro que ja nao existe e corta texto muito longo', () => {
    const mapa = mapaDe(['fantasma', { estado: 'terminou' }, 100], ['a', { estado: 'terminou', mensagem: 'x'.repeat(400) }, 200])
    const lista = avisosDaAtencao(mapa, quadros)
    expect(lista).toHaveLength(1)
    expect(lista[0]?.texto.length).toBeLessThanOrEqual(140)
    expect(lista[0]?.texto.endsWith('…')).toBe(true)
  })
})

describe('avisosDoUso', () => {
  const AGORA = 1_000_000_000
  const perfis = [{ id: 'emp', nome: 'Empresa' }, { id: 'pes', nome: 'Pessoal' }]
  const uso = (perfilId: string, [cinco, semana]: [number | null, number | null], zeraEm: number | null, quando = AGORA): UsoConta => ({
    perfilId,
    cincoHoras: cinco === null ? null : { usado: cinco, zeraEm },
    semana: semana === null ? null : { usado: semana, zeraEm: null },
    quando,
  })

  it('84% da cota de 5 h, como na foto', () => {
    const [a] = avisosDoUso([uso('emp', [84, 10], AGORA + 48 * 60_000)], perfis, AGORA)
    expect(a?.titulo).toBe('Conta Empresa perto do limite')
    expect(a?.texto).toBe('84% da cota de 5 h. Volta em 48 min.')
    expect(a?.tipo).toBe('limite')
    expect(a?.id).toBe('conta:emp:alerta')
    expect(a?.quadroId).toBeUndefined()
  })

  it('abaixo de 70% nao avisa; 90% muda o nivel (e o id)', () => {
    expect(avisosDoUso([uso('emp', [69, 10], null)], perfis, AGORA)).toEqual([])
    expect(avisosDoUso([uso('emp', [70, 10], null)], perfis, AGORA)[0]?.id).toBe('conta:emp:alerta')
    expect(avisosDoUso([uso('emp', [90, 10], null)], perfis, AGORA)[0]?.id).toBe('conta:emp:perigo')
  })

  it('so diz o que e verdade: sem hora de zerar, sem "Volta"; so a semana cheia fala da semana', () => {
    expect(avisosDoUso([uso('emp', [80, null], null)], perfis, AGORA)[0]?.texto).toBe('80% da cota de 5 h.')
    expect(avisosDoUso([uso('emp', [10, 95], null)], perfis, AGORA)[0]?.texto).toBe('95% da cota da semana.')
  })

  it('escolhe o limite mais cheio quando os dois passam', () => {
    expect(avisosDoUso([uso('emp', [75, 92], null)], perfis, AGORA)[0]?.texto).toMatch(/^92% da cota da semana/)
  })

  it('quem ja zerou, dado velho (mais de 1 h) e conta que nao existe mais ficam de fora', () => {
    expect(avisosDoUso([uso('emp', [95, 10], AGORA - 1)], perfis, AGORA)).toEqual([])
    expect(avisosDoUso([uso('emp', [95, 10], null, AGORA - 61 * 60_000)], perfis, AGORA)).toEqual([])
    expect(avisosDoUso([uso('sumiu', [95, 10], null)], perfis, AGORA)).toEqual([])
  })

  it('mais de um dia para zerar: "Volta sex 09:00" sem "em"', () => {
    const zera = AGORA + 30 * 3_600_000
    expect(avisosDoUso([uso('emp', [80, 10], zera)], perfis, AGORA)[0]?.texto).toMatch(/^80% da cota de 5 h\. Volta [a-zç]{3} \d\d:\d\d\.$/)
  })

  it('todosOsAvisos poe agentes e contas na mesma ordem, do mais novo ao mais antigo', () => {
    const doUso = avisosDoUso([uso('emp', [80, null], null, AGORA)], perfis, AGORA)
    const daAtencao = avisosDaAtencao(mapaDe(['a', { estado: 'terminou' }, AGORA + 5]), [quadro('a')])
    expect(todosOsAvisos(daAtencao, doUso).map((a) => a.tipo)).toEqual(['terminou', 'limite'])
  })
})

describe('deveAvisar', () => {
  const agora = 100_000

  it('nao avisa o quadro em foco, avisa os outros', () => {
    const a = aviso('x', 'terminou', agora, { quadroId: 'q1' })
    expect(deveAvisar(a, { foco: 'q1', agora })).toBe(false)
    expect(deveAvisar(a, { foco: 'q2', agora })).toBe(true)
    expect(deveAvisar(a, { foco: null, agora })).toBe(true)
  })

  it('aviso de conta nao tem quadro: o foco nao o esconde', () => {
    expect(deveAvisar(aviso('c', 'limite', agora), { foco: 'q1', agora })).toBe(true)
  })

  it('aviso velho (de antes) nao vira cartao: a borda e 30 s', () => {
    expect(deveAvisar(aviso('x', 'erro', agora - JANELA_NOVO_MS), { foco: null, agora })).toBe(true)
    expect(deveAvisar(aviso('x', 'erro', agora - JANELA_NOVO_MS - 1), { foco: null, agora })).toBe(false)
  })
})

describe('juntar', () => {
  it('um aviso so continua como esta', () => {
    const [c] = juntar([aviso('a', 'terminou', 1000, { titulo: 'A terminou', texto: 'ok', quadroId: 'qa' })])
    expect(c).toMatchObject({ id: 'a', titulo: 'A terminou', texto: 'ok', quadroId: 'qa', ids: ['a'] })
  })

  it('do mesmo tipo com ate 5 s entre um e outro viram um cartao; o clique leva ao primeiro', () => {
    const lista = [
      aviso('Arquiteto', 'terminou', 1000, { quadroId: 'q1' }),
      aviso('Designer A', 'terminou', 1000 + JANELA_JUNTAR_MS, { quadroId: 'q2' }),
      aviso('Designer B', 'terminou', 1000 + 2 * JANELA_JUNTAR_MS, { quadroId: 'q3' }),
    ]
    const cartoes = juntar(lista)
    expect(cartoes).toHaveLength(1)
    expect(cartoes[0]).toMatchObject({
      titulo: '3 agentes terminaram',
      texto: 'Arquiteto, Designer A e Designer B',
      quadroId: 'q1',
      id: 'Arquiteto',
      quando: 1000 + 2 * JANELA_JUNTAR_MS,
      ids: ['Arquiteto', 'Designer A', 'Designer B'],
    })
  })

  it('a borda: 5000 ms junta, 5001 ms separa', () => {
    expect(juntar([aviso('a', 'terminou', 0), aviso('b', 'terminou', 5000)])).toHaveLength(1)
    expect(juntar([aviso('a', 'terminou', 0), aviso('b', 'terminou', 5001)])).toHaveLength(2)
  })

  it('a janela e entre vizinhos, nao desde o primeiro', () => {
    const lista = [aviso('a', 'erro', 0), aviso('b', 'erro', 4000), aviso('c', 'erro', 8000), aviso('d', 'erro', 14000)]
    const cartoes = juntar(lista)
    expect(cartoes.map((c) => c.ids)).toEqual([['d'], ['a', 'b', 'c']])
  })

  it('tipos diferentes nunca se juntam, mesmo colados', () => {
    const cartoes = juntar([aviso('a', 'terminou', 0), aviso('b', 'erro', 1000), aviso('c', 'terminou', 2000)])
    expect(cartoes.map((c) => c.ids)).toEqual([['a', 'c'], ['b']])
  })

  it('o titulo junto muda por tipo', () => {
    const dois = (tipo: Aviso['tipo']): string => (juntar([aviso('a', tipo, 0), aviso('b', tipo, 100)])[0] as { titulo: string }).titulo
    expect(dois('erro')).toBe('2 agentes deram erro')
    expect(dois('pergunta')).toBe('2 agentes esperam você')
    expect(dois('limite')).toBe('2 contas perto do limite')
  })

  it('do mais novo ao mais antigo', () => {
    const cartoes = juntar([aviso('velho', 'erro', 0), aviso('novo', 'terminou', 60_000)])
    expect(cartoes.map((c) => c.id)).toEqual(['novo', 'velho'])
  })
})

describe('listaDeNomes', () => {
  it('um, dois, tres e mais de tres', () => {
    expect(listaDeNomes(['A'])).toBe('A')
    expect(listaDeNomes(['A', 'B'])).toBe('A e B')
    expect(listaDeNomes(['A', 'B', 'C'])).toBe('A, B e C')
    expect(listaDeNomes(['A', 'B', 'C', 'D', 'E'])).toBe('A, B, C e mais 2')
  })
})

describe('naTela', () => {
  const cartoes = (n: number) => juntar(Array.from({ length: n }, (_, i) => aviso(`a${i}`, 'terminou', i * 60_000)))

  it('no maximo 3, os mais novos; o resto fica so na lista', () => {
    expect(MAX_NA_TELA).toBe(3)
    expect(naTela(cartoes(2))).toHaveLength(2)
    expect(naTela(cartoes(3))).toHaveLength(3)
    const quatro = naTela(cartoes(4))
    expect(quatro).toHaveLength(3)
    expect(quatro.map((c) => c.id)).toEqual(['a3', 'a2', 'a1'])
  })
})
