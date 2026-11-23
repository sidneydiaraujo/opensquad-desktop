import { describe, expect, it } from 'vitest'
import { GUARDAR_CAIXA, TEXTO_MENU_EFFORT, TEXTO_SELETOR_EFFORT } from '../../shared/contratoClaude'
import { mostraTexto, podeAoVivo, teclasDoSeletor, trocarEsforcoAoVivo } from './esforcoAoVivo'

const E = '\x1b[D'
const D = '\x1b[C'

describe('esforco ao vivo (D70)', () => {
  it('acha o texto mesmo com sequencias de terminal e sem os espacos', () => {
    expect(mostraTexto("\x1b[1mSet\x1b[3Cthe model's\x1b]0;x\x07 effort level", TEXTO_MENU_EFFORT)).toBe(true)
    expect(mostraTexto('Free up context', TEXTO_MENU_EFFORT)).toBe(false)
  })

  it('setas: tudo para a esquerda e depois ate o nivel; max vai ate o fim', () => {
    expect(teclasDoSeletor('low')).toEqual([E, E, E, E, E])
    expect(teclasDoSeletor('high')).toEqual([E, E, E, E, E, D, D])
    expect(teclasDoSeletor('max')).toEqual([E, E, E, E, E, D, D, D, D, D])
  })

  it('vale parado, pronto sem estado e trabalhando; esperando voce nao', () => {
    expect(podeAoVivo('trabalhando', true)).toBe(true)
    expect(podeAoVivo('parado', false)).toBe(true)
    expect(podeAoVivo(undefined, true)).toBe(true)
    expect(podeAoVivo(undefined, false)).toBe(false)
    expect(podeAoVivo('esperando', true)).toBe(false)
  })

  const montar = (telas: Record<string, boolean>) => {
    const escrito: string[] = []
    const deps = {
      escrever: (_id: string, dados: string) => void escrito.push(dados),
      esperar: async () => {},
      aguardarSaida: async (_id: string, achou: (s: string) => boolean) =>
        Object.entries(telas).some(([texto, aparece]) => aparece && achou(texto)),
    }
    return { deps, escrito }
  }

  it('com menu e seletor: guarda a caixa, /effort, Enter, setas e s', async () => {
    const { deps, escrito } = montar({ [TEXTO_MENU_EFFORT]: true, [TEXTO_SELETOR_EFFORT]: true })
    expect(await trocarEsforcoAoVivo(deps, 'q1', 'high')).toBe(true)
    expect(escrito).toEqual([GUARDAR_CAIXA, '/effort', '\r', E, E, E, E, E, D, D, 's'])
  })

  it('sem o menu: apaga o que digitou, devolve a caixa e nao aperta Enter', async () => {
    const { deps, escrito } = montar({ [TEXTO_MENU_EFFORT]: false })
    expect(await trocarEsforcoAoVivo(deps, 'q1', 'high')).toBe(false)
    expect(escrito).toEqual([GUARDAR_CAIXA, '/effort', '\x7f'.repeat(7), GUARDAR_CAIXA])
  })

  it('sem o seletor: para depois do Enter, sem setas nem s', async () => {
    const { deps, escrito } = montar({ [TEXTO_MENU_EFFORT]: true, [TEXTO_SELETOR_EFFORT]: false })
    expect(await trocarEsforcoAoVivo(deps, 'q1', 'low')).toBe(false)
    expect(escrito).toEqual([GUARDAR_CAIXA, '/effort', '\r'])
  })
})
