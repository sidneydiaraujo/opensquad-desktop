import { describe, expect, it } from 'vitest'
import { Telinha } from './telinha'

const ler = (dados: string[], colunas = 40, altura = 6): string[] => {
  const t = new Telinha(colunas, altura)
  for (const d of dados) t.escrever(d)
  return t.texto().trimEnd().split('\n')
}

describe('Telinha', () => {
  it('le o que o programa posicionou, sem cor, titulo nem link', () => {
    expect(ler(['\x1b]0;titulo\x07\x1b[2;3H\x1b[38;2;1;2;3m> No, exit\x1b[m\r\n  \x1b]8;;http://x\x1b\\Yes\x1b]8;;\x1b\\'])).toEqual(['', '  > No, exit', '  Yes'])
  })

  it('redesenho so das letras que mudaram', () => {
    expect(ler(['agents', '\x1b[1;1H←\x1b[4C!'])).toEqual(['←gent!'])
    expect(ler(['> No\r\n  Yes', '\x1b[1;1H \x1b[2;1H>'])).toEqual(['  No', '> Yes'])
  })

  it('apaga linha, pedaco e tela; quebra e rola no fim', () => {
    expect(ler(['abcdef\x1b[1;3H\x1b[2X'])).toEqual(['ab  ef'])
    expect(ler(['abcdef\x1b[1;3H\x1b[K'])).toEqual(['ab'])
    expect(ler(['velho\x1b[2J\x1b[Hnovo'])).toEqual(['novo'])
    expect(ler(['abcde'], 3, 6)).toEqual(['abc', 'de'])
    expect(ler(['1\r\n2\r\n3'], 5, 2)).toEqual(['2', '3'])
  })

  it('sequencia cortada entre dois pedacos', () => {
    expect(ler(['a\x1b[1', ';5Hb'])).toEqual(['a   b'])
    expect(ler(['a\x1b]0;tit', 'ulo\x07b'])).toEqual(['ab'])
  })
})
