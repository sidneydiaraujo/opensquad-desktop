import { describe, expect, it } from 'vitest'
import { barrasDoEsforco, dadosDaFaixa, partesDaFaixa } from './estadoDaFaixa'

describe('dadosDaFaixa', () => {
  it('trabalhando, esperando e pronto: palavra, icone e classe de estado', () => {
    expect(dadosDaFaixa({ estado: 'trabalhando', mensagem: 'criando 3 colegas' })).toEqual({
      tom: 'trab',
      palavra: 'Trabalhando',
      icone: 'gira',
      classeSelo: 'selo-trabalhando',
      detalhe: 'criando 3 colegas',
    })
    expect(dadosDaFaixa({ estado: 'esperando', mensagem: 'pergunta se pode sobrescrever' })).toMatchObject({
      tom: 'esp',
      palavra: 'Esperando você',
      classeSelo: 'selo-esperando',
      detalhe: 'pergunta se pode sobrescrever',
    })
    expect(dadosDaFaixa({ estado: 'terminou' })).toMatchObject({ tom: 'ok', palavra: 'Pronto', classeSelo: 'selo-terminou', detalhe: '' })
  })

  it('esperando sem frase diz o motivo', () => {
    expect(dadosDaFaixa({ estado: 'esperando', motivo: 'permissao' })?.detalhe).toBe('pedindo permissão')
    expect(dadosDaFaixa({ estado: 'esperando', motivo: 'login' })?.detalhe).toBe('entrar de novo')
    expect(dadosDaFaixa({ estado: 'esperando' })?.detalhe).toBe('')
  })

  it('erro tem a sua classe; parado e sem aviso nao tem faixa de estado', () => {
    expect(dadosDaFaixa({ estado: 'erro', mensagem: ' falhou ' })).toMatchObject({ tom: 'erro', classeSelo: 'selo-erro', detalhe: 'falhou' })
    expect(dadosDaFaixa({ estado: 'parado' })).toBeNull()
    expect(dadosDaFaixa(undefined)).toBeNull()
  })
})

describe('partesDaFaixa', () => {
  const claude = { provedor: 'claude' as const, encerrado: false }

  it('agente Claude aberto sempre tem faixa, neutra sem estado: so modelo e anel', () => {
    expect(partesDaFaixa({ ...claude, tipo: 'agente', aviso: undefined })).toEqual({ dados: null, modelo: true, anel: true })
    expect(partesDaFaixa({ ...claude, tipo: 'agente', aviso: { estado: 'parado' } })).toEqual({ dados: null, modelo: true, anel: true })
  })

  it('agente Claude com estado: o estado, o chip e o anel', () => {
    const partes = partesDaFaixa({ ...claude, tipo: 'agente', aviso: { estado: 'trabalhando' } })
    expect(partes).toMatchObject({ modelo: true, anel: true })
    expect(partes?.dados?.palavra).toBe('Trabalhando')
  })

  it('agente de outro provedor: sem estado, nada; com estado, so o estado e o anel', () => {
    expect(partesDaFaixa({ tipo: 'agente', provedor: 'codex', encerrado: false, aviso: undefined })).toBeNull()
    expect(partesDaFaixa({ tipo: 'agente', provedor: 'codex', encerrado: false, aviso: { estado: 'terminou' } })).toMatchObject({
      modelo: false,
      anel: true,
    })
  })

  it('encerrado ou hibernado: sem faixa', () => {
    expect(partesDaFaixa({ tipo: 'agente', provedor: 'claude', encerrado: true, aviso: { estado: 'trabalhando' } })).toBeNull()
    expect(partesDaFaixa({ tipo: 'terminal', provedor: 'claude', encerrado: true, aviso: { estado: 'trabalhando' } })).toBeNull()
  })

  it('terminal comum so tem faixa quando um agente rodando nele avisou o estado, e sem modelo nem anel', () => {
    expect(partesDaFaixa({ ...claude, tipo: 'terminal', aviso: undefined })).toBeNull()
    expect(partesDaFaixa({ ...claude, tipo: 'terminal', aviso: { estado: 'parado' } })).toBeNull()
    expect(partesDaFaixa({ ...claude, tipo: 'terminal', aviso: { estado: 'esperando' } })).toMatchObject({ modelo: false, anel: false })
  })
})

describe('barrasDoEsforco', () => {
  it('de uma a quatro barras; xhigh e max enchem tudo', () => {
    expect(['low', 'medium', 'high', 'xhigh', 'max'].map((e) => barrasDoEsforco(e as never))).toEqual([1, 2, 3, 4, 4])
  })

  it('sem esforco conhecido, nenhuma acesa', () => {
    expect(barrasDoEsforco(null)).toBe(0)
    expect(barrasDoEsforco(undefined)).toBe(0)
  })
})
