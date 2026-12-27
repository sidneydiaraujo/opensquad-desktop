import { describe, expect, it } from 'vitest'
import { colorir, LIMITE_COR } from './colorir'

const de = (texto: string, nome: string): string[] => colorir(texto, nome).filter((p) => p.classe).map((p) => `${p.classe}:${p.texto}`)

describe('colorir', () => {
  it('os pedacos juntos sao sempre o texto inteiro', () => {
    const texto = 'const a = `x${1}` // fim\n/* aberto "'
    for (const nome of ['a.ts', 'a.py', 'a.sql', 'a.html', 'a.css', 'a.json', 'a.txt']) expect(colorir(texto, nome).map((p) => p.texto).join('')).toBe(texto)
  })

  it('cada familia separa o que importa', () => {
    expect(de("const url = 'http://x' // nota\nif (n > 10) constante()", 'a.ts')).toEqual(['palavra:const', "texto:'http://x'", 'comentario:// nota', 'palavra:if', 'numero:10'])
    expect(de('nome: valor # nota\nurl: a#b', 'a.yml')).toEqual(['nome:nome', 'comentario:# nota', 'nome:url'])
    expect(de('SELECT nome FROM t -- x', 'a.sql')).toEqual(['palavra:SELECT', 'palavra:FROM', 'comentario:-- x'])
    expect(de(`<a href="x">d'água</a>`, 'a.html')).toEqual(['palavra:<a', 'nome:href', 'texto:"x"', 'palavra:>', 'palavra:</a', 'palavra:>'])
    expect(de('.a { color: #fff; margin: 4px }', 'a.css')).toEqual(['nome:color', 'numero:#fff', 'nome:margin', 'numero:4px'])
    expect(de('{"a": "b", "c": [1, true]}', 'a.json')).toEqual(['nome:"a"', 'texto:"b"', 'nome:"c"', 'numero:1', 'palavra:true'])
  })

  it('sem familia ou grande demais: um pedaco so, sem cor', () => {
    expect(colorir('const a', 'a.txt')).toHaveLength(1)
    expect(colorir('const a\n'.repeat(LIMITE_COR / 8 + 1), 'a.ts')).toHaveLength(1)
  })
})
