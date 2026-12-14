import { describe, expect, it } from 'vitest'
import { ehChavePreferencia } from '../../../shared/preferencias'
import { CHAVE_KANBAN_VIVO, ESTADO_PADRAO, estadoDoQuadro, lerEstados, textoComEstado } from './estadoKanban'

describe('lousa.kanbanVivo (D97, item 7)', () => {
  it('a chave esta na lista fechada das preferencias (nunca localStorage)', () => {
    expect(ehChavePreferencia(CHAVE_KANBAN_VIVO)).toBe(true)
  })

  it('nada guardado, texto estragado ou formato errado: fechada e normal', () => {
    expect(estadoDoQuadro(null, 'q1')).toEqual(ESTADO_PADRAO)
    expect(estadoDoQuadro('{nao e json', 'q1')).toEqual(ESTADO_PADRAO)
    expect(lerEstados('[1,2]')).toEqual({})
    expect(lerEstados('"x"')).toEqual({})
  })

  it('le aberta e modo de cada quadro; modo ruim cai no normal so naquele quadro', () => {
    const texto = JSON.stringify({ q1: { aberta: true, modo: 'max' }, q2: { aberta: true, modo: 'gigante' }, q3: 7 })
    expect(estadoDoQuadro(texto, 'q1')).toEqual({ aberta: true, modo: 'max' })
    expect(estadoDoQuadro(texto, 'q2')).toEqual({ aberta: true, modo: 'normal' })
    expect(estadoDoQuadro(texto, 'q3')).toEqual(ESTADO_PADRAO)
  })

  it('grava um quadro sem mexer nos outros e tira quem voltou ao padrao', () => {
    const um = textoComEstado(null, 'q1', { aberta: true, modo: 'min' })
    const dois = textoComEstado(um, 'q2', { aberta: true, modo: 'normal' })
    expect(JSON.parse(dois)).toEqual({ q1: { aberta: true, modo: 'min' }, q2: { aberta: true, modo: 'normal' } })
    const volta = textoComEstado(dois, 'q1', { aberta: false, modo: 'normal' })
    expect(JSON.parse(volta)).toEqual({ q2: { aberta: true, modo: 'normal' } })
  })

  it('aberta com modo guardado: fechar guarda o modo para a proxima vez', () => {
    const texto = textoComEstado(null, 'q1', { aberta: false, modo: 'max' })
    expect(estadoDoQuadro(texto, 'q1')).toEqual({ aberta: false, modo: 'max' })
  })
})
