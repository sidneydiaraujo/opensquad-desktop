import { describe, expect, it } from 'vitest'
import { barrasDoEsforco, dadosDaFaixa, FAIXA_DORMINDO, partesDaFaixa } from './estadoDaFaixa'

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

  it('agente Codex (T48.7): modelo e anel como o Claude, com ou sem estado; conta desconhecida, nada', () => {
    expect(partesDaFaixa({ tipo: 'agente', provedor: 'codex', encerrado: false, aviso: undefined })).toEqual({ dados: null, modelo: true, anel: true })
    expect(partesDaFaixa({ tipo: 'agente', provedor: 'codex', encerrado: false, aviso: { estado: 'terminou' } })).toMatchObject({
      modelo: true,
      anel: true,
    })
    expect(partesDaFaixa({ tipo: 'agente', provedor: undefined, encerrado: false, aviso: undefined })).toBeNull()
  })

  it('dormindo: "Dormindo" no lugar do estado (a pergunta some ate acordar), com modelo e anel', () => {
    const esperando = { estado: 'esperando' as const, motivo: 'permissao' as const }
    expect(partesDaFaixa({ ...claude, tipo: 'agente', dormindo: true, aviso: esperando })).toEqual({ dados: FAIXA_DORMINDO, modelo: true, anel: true })
    expect(FAIXA_DORMINDO).toMatchObject({ tom: 'dorme', icone: 'lua', detalhe: 'acorda quando você escrever' })
    expect(partesDaFaixa({ tipo: 'agente', provedor: 'codex', encerrado: false, dormindo: true, aviso: undefined })).toMatchObject({ modelo: true, anel: true })
    // acordou: o aviso guardado volta a aparecer
    expect(partesDaFaixa({ ...claude, tipo: 'agente', dormindo: false, aviso: esperando })?.dados?.palavra).toBe('Esperando você')
    // encerrado vence dormindo
    expect(partesDaFaixa({ ...claude, encerrado: true, tipo: 'agente', dormindo: true, aviso: undefined })).toBeNull()
  })

  it('terminal comum dormindo (D112): diz que dorme, sem modelo nem anel', () => {
    expect(partesDaFaixa({ tipo: 'terminal', provedor: 'claude', encerrado: false, dormindo: true, aviso: { estado: 'trabalhando' } })).toMatchObject({
      dados: { palavra: 'Dormindo', detalhe: 'volta vazio, na mesma pasta' },
      modelo: false,
      anel: false,
    })
  })

  it('encerrado: sem faixa', () => {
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
    expect(['low', 'medium', 'high', 'xhigh', 'max', 'ultra'].map((e) => barrasDoEsforco(e as never))).toEqual([1, 2, 3, 4, 4, 4])
  })

  it('sem esforco conhecido, nenhuma acesa', () => {
    expect(barrasDoEsforco(null)).toBe(0)
    expect(barrasDoEsforco(undefined)).toBe(0)
  })
})
