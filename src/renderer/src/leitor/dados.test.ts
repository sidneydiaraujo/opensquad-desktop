import { describe, expect, it } from 'vitest'
import { contarNos, filhosDe, lerJson, lerTabela, NumeroCru } from './dados'

describe('lerJson', () => {
  it('le, e guarda o numero grande como esta escrito', () => {
    const r = lerJson('{"id": 12345678901234567890, "n": 1.50, "lista": []}')
    expect(r.ok && filhosDe(r.valor)).toEqual([['id', new NumeroCru('12345678901234567890')], ['n', 1.5], ['lista', []]])
    expect(filhosDe(new NumeroCru('1'))).toBeNull()
  })

  it('com comentario ou estragado: nao da arvore', () => {
    expect(lerJson('{ // nota\n "a": 1 }').ok).toBe(false)
    expect(lerJson('').ok).toBe(false)
  })

  it('contarNos para no teto', () => {
    expect(contarNos({ a: [1, 2], b: 'x' }, 100)).toBe(5)
    expect(contarNos(Array.from({ length: 5000 }, () => 0), 10)).toBe(10)
  })
})

describe('lerTabela', () => {
  it('ponto e virgula, virgula ou tab; aspas guardam separador, quebra e aspas', () => {
    expect(lerTabela('nome;valor\r\nAna;1,50\r\n')).toEqual([['nome', 'valor'], ['Ana', '1,50']])
    expect(lerTabela('a,b\n"x, y","disse ""oi""\nali"')).toEqual([['a', 'b'], ['x, y', 'disse "oi"\nali']])
    expect(lerTabela('a\tb\n1\t')).toEqual([['a', 'b'], ['1', '']])
    expect(lerTabela('')).toEqual([])
  })
})
