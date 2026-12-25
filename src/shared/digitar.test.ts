import { describe, expect, it } from 'vitest'
import { PAUSA_ENTER_MS } from './contratoClaude'
import { apertarEnter, digitarMensagem, montarEnvio, montarRascunho } from './digitar'

function teclado() {
  const feito: string[] = []
  return {
    feito,
    escrever: (d: string) => void feito.push(d),
    esperar: async (ms: number) => void feito.push(`<${ms}>`),
  }
}

describe('montarEnvio', () => {
  it('uma linha: o texto e o Enter separados', () => {
    expect(montarEnvio('rode os testes')).toEqual(['rode os testes', '\r'])
  })

  it('varias linhas vao como colagem, sem as quebras do fim', () => {
    expect(montarEnvio('faça commit\r\ne push\n\n')).toEqual(['\x1b[200~faça commit\ne push\x1b[201~', '\r'])
  })

  it('so espacos: nada para enviar', () => {
    expect(montarEnvio('  \n ')).toBeNull()
  })

  describe('caracteres de controle (D73)', () => {
    it('o fim da colagem dentro do texto nao fecha a colagem antes da hora', () => {
      const [corpo] = montarEnvio('um\n\x1b[201~\rdois') ?? ['']
      expect(corpo).toBe('\x1b[200~um\n[201~\ndois\x1b[201~')
      // so o inicio e o fim que a Lousa pos: nenhum ESC sobrou no meio
      expect(corpo.slice(1, -6).includes('\x1b')).toBe(false)
    })

    it('uma linha: ESC, Ctrl+C e o resto dos controles somem; Enter no meio vira quebra de linha', () => {
      expect(montarEnvio('a\x1bb\x03c\x7fd\x9be')).toEqual(['abcde', '\r'])
      expect(montarEnvio('a\x1b[201~\rb')).toEqual(['\x1b[200~a[201~\nb\x1b[201~', '\r'])
    })

    it('tabulacao e acento ficam; texto so de controle nao envia nada', () => {
      expect(montarEnvio('a\tb ção')).toEqual(['a\tb ção', '\r'])
      expect(montarEnvio('\x1b\x03\x00')).toBeNull()
    })
  })
})

describe('digitarMensagem e apertarEnter (R4.22)', () => {
  it('texto, a pausa do contrato e o Enter, nesta ordem', async () => {
    const t = teclado()
    expect(await digitarMensagem(t, 'oi')).toBe(true)
    expect(t.feito).toEqual(['oi', `<${PAUSA_ENTER_MS}>`, '\r'])
  })

  it('texto vazio nao digita nada', async () => {
    const t = teclado()
    expect(await digitarMensagem(t, '   ')).toBe(false)
    expect(t.feito).toEqual([])
  })

  it('apertarEnter so pausa e aperta', async () => {
    const t = teclado()
    await apertarEnter(t)
    expect(t.feito).toEqual([`<${PAUSA_ENTER_MS}>`, '\r'])
  })
})

describe('montarRascunho (D114)', () => {
  it('o texto sem Enter: uma linha direto, varias como colagem; vazio nada; controles saem', () => {
    expect(montarRascunho('rode os testes\n')).toBe('rode os testes')
    expect(montarRascunho('um\ndois')).toBe('\x1b[200~um\ndois\x1b[201~')
    expect(montarRascunho(' \n')).toBeNull()
    expect(montarRascunho('a\x03b\rc')).toBe('\x1b[200~ab\nc\x1b[201~')
  })
})
