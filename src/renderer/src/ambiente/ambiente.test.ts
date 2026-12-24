import { beforeEach, describe, expect, it } from 'vitest'
import { BOTOES_GAVETA, GRUPOS } from '../lousa/barra/ferramentas'
import { lerPreferencia, usarPreferenciasDeTeste } from '../preferencias/loja'
import { alternarTelaLimpa, ambienteAtual, apareceEm, escondidosDoTexto, esquecerAmbiente, mostrarElementos } from './ambiente'
import { GRUPOS_DO_AMBIENTE, TODOS_OS_ELEMENTOS } from './elementos'

beforeEach(() => {
  usarPreferenciasDeTeste()
  esquecerAmbiente()
})
const aparece = (id: (typeof TODOS_OS_ELEMENTOS)[number]): boolean => apareceEm(ambienteAtual(), id)

describe('elementos', () => {
  it('todo botao da barra da esquerda pode ser escolhido, na mesma ordem', () => {
    const daBarra = [...BOTOES_GAVETA.map((b) => `gaveta-${b.gaveta}`), ...GRUPOS.flat().map((f) => f.id)]
    expect(TODOS_OS_ELEMENTOS.filter((id) => daBarra.includes(id))).toEqual(daBarra)
  })
  it('nenhum repetido, e o mapa nao esta na lista', () => {
    expect(new Set(TODOS_OS_ELEMENTOS).size).toBe(TODOS_OS_ELEMENTOS.length)
    expect(TODOS_OS_ELEMENTOS.some((id) => id.includes('mapa'))).toBe(false)
  })
})

describe('ambiente', () => {
  it('de fabrica aparece tudo', () => expect(TODOS_OS_ELEMENTOS.every(aparece)).toBe(true))
  it('so tres de planejamento', () => {
    const plano = GRUPOS_DO_AMBIENTE.find((g) => g.titulo === 'Planejamento')!.elementos.map((e) => e.id)
    mostrarElementos(plano, false)
    mostrarElementos(['sticky', 'seta', 'frame'], true)
    expect(plano.filter(aparece)).toEqual(['sticky', 'seta', 'frame'])
    expect(aparece('busca')).toBe(true)
  })
  it('a escolha fica guardada; reabrir le a mesma', () => {
    mostrarElementos(['marca', 'uso'], false)
    expect(JSON.parse(lerPreferencia('lousa.ambiente') ?? '')).toEqual(['marca', 'uso'])
    esquecerAmbiente()
    expect(TODOS_OS_ELEMENTOS.filter((id) => !aparece(id))).toEqual(['marca', 'uso'])
  })
  it('a tela limpa esconde tudo e devolve a escolha; nao e gravada', () => {
    mostrarElementos(['marca'], false)
    alternarTelaLimpa()
    expect(TODOS_OS_ELEMENTOS.some(aparece)).toBe(false)
    alternarTelaLimpa()
    expect(TODOS_OS_ELEMENTOS.filter((id) => !aparece(id))).toEqual(['marca'])
    alternarTelaLimpa()
    esquecerAmbiente()
    expect(aparece('busca')).toBe(true)
  })
  it('mudar a escolha sai da tela limpa', () => {
    alternarTelaLimpa()
    mostrarElementos(['uso'], false)
    expect([aparece('busca'), aparece('uso')]).toEqual([true, false])
  })
  it('guardado estragado ou de outra versao: so o que presta', () => {
    for (const ruim of [null, '', '{{', 'null', '{"a":1}', '7']) expect([...escondidosDoTexto(ruim)]).toEqual([])
    expect([...escondidosDoTexto('["marca","nao-existe",3,"marca"]')]).toEqual(['marca'])
  })
})
