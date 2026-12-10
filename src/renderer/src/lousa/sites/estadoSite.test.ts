import { describe, expect, it } from 'vitest'
import type { EventoSite } from '../../../../shared/ipcSite'
import { aplicarEvento, AVISO_FORA_MS, fraseDaPagina, PAGINA_INICIAL } from './estadoSite'

const ev = (situacao: EventoSite['situacao'], titulo: string | null = null): EventoSite => ({ id: 's1', situacao, titulo })

describe('aplicarEvento', () => {
  it('carregando, pronto e erro trocam a situacao e o titulo', () => {
    const a = aplicarEvento(undefined, ev('carregando'), 0)
    expect(a).toEqual({ situacao: 'carregando', titulo: null, foraAte: null })
    expect(aplicarEvento(a, ev('pronto', 'Pagina de prova'), 5)).toEqual({ situacao: 'pronto', titulo: 'Pagina de prova', foraAte: null })
    expect(aplicarEvento(a, ev('erro'), 5).situacao).toBe('erro')
  })
  it('fora-da-lista nao muda a situacao: so liga o aviso por alguns segundos', () => {
    const pronta = aplicarEvento(undefined, ev('pronto', 'Titulo'), 0)
    const fora = aplicarEvento(pronta, ev('fora-da-lista', 'Titulo'), 1000)
    expect(fora.situacao).toBe('pronto')
    expect(fora.foraAte).toBe(1000 + AVISO_FORA_MS)
  })
  it('outro fora-da-lista com o aviso ligado nao o estica', () => {
    const a = aplicarEvento(aplicarEvento(undefined, ev('pronto'), 0), ev('fora-da-lista'), 1000)
    expect(aplicarEvento(a, ev('fora-da-lista'), 2000).foraAte).toBe(1000 + AVISO_FORA_MS)
  })
})

describe('fraseDaPagina', () => {
  const pronta = { situacao: 'pronto' as const, titulo: 'ChatGPT', foraAte: null }
  it('cada situacao tem a sua frase', () => {
    expect(fraseDaPagina(PAGINA_INICIAL, 0, false)).toEqual({ texto: 'Carregando…', tom: 'neutro' })
    expect(fraseDaPagina(pronta, 0, false)).toEqual({ texto: 'ChatGPT', tom: 'neutro' })
    expect(fraseDaPagina({ ...pronta, titulo: null }, 0, false).texto).toBe('Pronto')
    expect(fraseDaPagina({ ...pronta, situacao: 'erro' }, 0, false).tom).toBe('erro')
  })
  it('o aviso do link vale so ate o instante dele', () => {
    const avisando = { ...pronta, foraAte: 1000 }
    expect(fraseDaPagina(avisando, 999, false)).toEqual({ texto: 'Link aberto no navegador', tom: 'aviso' })
    expect(fraseDaPagina(avisando, 1000, false).texto).toBe('ChatGPT')
  })
  it('dormindo vence o resto', () => {
    expect(fraseDaPagina({ ...pronta, foraAte: 9999 }, 0, true).texto).toBe('Dormindo')
  })
})
