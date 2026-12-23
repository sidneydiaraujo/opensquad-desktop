import { describe, expect, it } from 'vitest'
import { leiturasDaLinha, pastasNoTexto, pastasPorPerto, textoDaLinhaLogica } from './linhaLogica'
import { acharLinks, arquivoDeUri, linkNaCelula, semSobrepor } from './links'

const textos = (linha: string): Array<[string, string]> => acharLinks(linha).map((l) => [l.tipo, l.texto])
/** Sem os candidatos com espaco ("Editei a.md"), que o main descarta por nao existirem. */
const simples = (linha: string): Array<[string, string]> => textos(linha).filter(([, t]) => !t.includes(' '))

describe('acharLinks', () => {
  it('URL sem a pontuacao do fim', () => {
    expect(textos('Veja https://github.com/x/y. e (http://localhost:3000/a?b=1).')).toEqual([
      ['url', 'https://github.com/x/y'],
      ['url', 'http://localhost:3000/a?b=1'],
    ])
  })

  it('caminhos com pasta, com linha e coluna, e absolutos do Windows', () => {
    expect(simples('Editei src/main/index.ts e docs/ESTADO.md:12 (ver ./a/b.tsx:3:7).')).toEqual([
      ['arquivo', 'src/main/index.ts'],
      ['arquivo', 'docs/ESTADO.md:12'],
      ['arquivo', './a/b.tsx:3:7'],
    ])
    expect(simples('Salvo em C:\\Users\\sidne\\pessoal\\lousa-ia\\docs\\roteiro.md')).toEqual([
      ['arquivo', 'C:\\Users\\sidne\\pessoal\\lousa-ia\\docs\\roteiro.md'],
    ])
  })

  it('nome solto so com extensao conhecida; versao, e.g. e pasta sem arquivo ficam de fora', () => {
    expect(simples('Atualizei package.json e README.md')).toEqual([
      ['arquivo', 'package.json'],
      ['arquivo', 'README.md'],
    ])
    expect(textos('Electron 41.10.7, v1.2, e.g. isso, src/main, a.b.c')).toEqual([])
  })

  it('o caminho dentro de uma URL nao vira outro link', () => {
    expect(textos('https://x.com/docs/a.md')).toEqual([['url', 'https://x.com/docs/a.md']])
  })

  it('posicoes batem com o texto', () => {
    const linha = 'ok: docs/a.md'
    const [l] = acharLinks(linha)
    expect(linha.slice(l!.inicio, l!.fim)).toBe('docs/a.md')
  })
})

describe('acharLinks: nomes que antes ficavam de fora (Fatia 50)', () => {
  it('acento no nome e na pasta', () => {
    expect(simples('Criei relatório.md e docs/decisões/ação.md')).toEqual([
      ['arquivo', 'relatório.md'],
      ['arquivo', 'docs/decisões/ação.md'],
    ])
  })

  it('nome com espaco: item de lista, entre aspas e caminho inteiro', () => {
    expect(textos('  - Plano geral do app.md')).toContainEqual(['arquivo', 'Plano geral do app.md'])
    expect(textos('abra "Plano geral.md" agora')).toContainEqual(['arquivo', 'Plano geral.md'])
    expect(textos('Salvei em C:\\Meus Docs\\nota um.md, pronto')).toContainEqual(['arquivo', 'C:\\Meus Docs\\nota um.md'])
  })

  it('Git Bash, pasta do usuario e arquivos sem extensao', () => {
    expect(textos('/c/Users/x/a.md ~/b/c.md .env.local Dockerfile')).toEqual([
      ['arquivo', '/c/Users/x/a.md'],
      ['arquivo', '~/b/c.md'],
      ['arquivo', '.env.local'],
      ['arquivo', 'Dockerfile'],
    ])
  })

  it('linha enorme de texto comum nao demora', () => {
    const linha = 'palavra solta com barra a/b e ponto. '.repeat(400)
    const t = performance.now()
    acharLinks(linha)
    expect(performance.now() - t).toBeLessThan(200)
  })
})

describe('semSobrepor e linkNaCelula', () => {
  it('fica o maior de cada lugar', () => {
    expect(semSobrepor([{ inicio: 5, fim: 9 }, { inicio: 0, fim: 9 }, { inicio: 12, fim: 15 }])).toEqual([
      { inicio: 0, fim: 9 },
      { inicio: 12, fim: 15 },
    ])
  })

  it('acha o link da celula, tambem quando ele ocupa duas linhas', () => {
    const link = { texto: 'x', range: { start: { x: 70, y: 3 }, end: { x: 8, y: 4 } }, abrir: () => undefined }
    expect(linkNaCelula([link], { x: 79, y: 3 }, 80)).toBe(link)
    expect(linkNaCelula([link], { x: 8, y: 4 }, 80)).toBe(link)
    expect(linkNaCelula([link], { x: 9, y: 4 }, 80)).toBeNull()
  })
})

describe('pastas citadas', () => {
  it('pega pastas, nunca arquivos nem enderecos de site', () => {
    expect(pastasNoTexto('Os arquivos estão em C:\\Users\\eu\\app\\docs:')).toEqual(['C:\\Users\\eu\\app\\docs'])
    expect(pastasNoTexto('em docs/plano e src/main/')).toEqual(['src/main/', 'docs/plano'])
    expect(pastasNoTexto('veja docs/a.md')).toEqual([])
    expect(pastasNoTexto('Os arquivos ficam em docs:')).toEqual(['docs'])
  })
})

describe('arquivoDeUri', () => {
  it('file:/// vira caminho do Windows; http e lixo = null', () => {
    expect(arquivoDeUri('file:///C:/Users/sidne/Meu%20Doc.md')).toBe('C:/Users/sidne/Meu Doc.md')
    expect(arquivoDeUri('https://x.com')).toBeNull()
    expect(arquivoDeUri('nao e uri')).toBeNull()
  })
})

describe('textoDaLinhaLogica', () => {
  const linha = (celulas: Array<[string, number]>, quebrada = false) => ({
    isWrapped: quebrada,
    length: celulas.length,
    getCell: (x: number) => {
      const c = celulas[x]
      return c ? { getChars: () => c[0], getWidth: () => c[1] } : undefined
    },
  })
  const letras = (t: string): Array<[string, number]> => [...t].map((c) => [c, 1])

  it('letra larga ocupa duas colunas; celula vazia vira espaco', () => {
    const r = textoDaLinhaLogica(
      [
        {
          y: 5,
          linha: linha([
            ['✅', 2],
            ['', 0],
            ['', 1],
            ['a', 1],
          ]),
        },
      ],
      80,
    )
    expect(r.texto).toBe('✅ a')
    expect(r.inicio).toEqual([
      { x: 1, y: 5 },
      { x: 3, y: 5 },
      { x: 4, y: 5 },
    ])
    expect(r.fim.map((c) => c.x)).toEqual([2, 3, 4])
  })

  it('para nas colunas do terminal', () => {
    expect(textoDaLinhaLogica([{ y: 1, linha: linha(letras('abc')) }], 2).texto).toBe('ab')
  })

  it('caminho quebrado em duas linhas vira um link so, do comeco ao fim', () => {
    const r = textoDaLinhaLogica(
      [
        { y: 7, linha: linha(letras('ver C:\\pasta\\lon')) },
        { y: 8, linha: linha(letras('go\\a.md:2 ok'), true) },
      ],
      80,
    )
    expect(r.texto).toBe('ver C:\\pasta\\longo\\a.md:2 ok')
    const [link] = acharLinks(r.texto)
    expect(link?.texto).toBe('C:\\pasta\\longo\\a.md:2')
    expect(r.inicio[link!.inicio]).toEqual({ x: 5, y: 7 })
    expect(r.fim[link!.fim - 1]).toEqual({ x: 9, y: 8 })
  })
})

describe('leiturasDaLinha e pastasPorPerto', () => {
  const buffer = (linhas: string[], colunas: number) => ({
    getLine: (i: number) => {
      const t = linhas[i]?.padEnd(colunas)
      return t === undefined ? undefined : { isWrapped: false, length: colunas, getCell: (x: number) => ({ getChars: () => t[x] ?? '', getWidth: () => 1 }) }
    },
  })

  it('caminho que o Claude cortou na borda e recuou: colado, com as celulas certas, das duas linhas', () => {
    const b = buffer(['● Criei C:\\app\\do', '  cs\\plano.md ok', 'fim'], 18)
    for (const i of [0, 1]) {
      const colada = leiturasDaLinha(b, i, 18).at(-1)!
      const link = acharLinks(colada.texto).find((l) => l.texto === 'C:\\app\\docs\\plano.md')!
      expect(colada.inicio[link.inicio]).toEqual({ x: 9, y: 1 })
      expect(colada.fim[link.fim - 1]).toEqual({ x: 13, y: 2 })
    }
  })

  it('linha que nao chega na borda fica sozinha', () => {
    expect(leiturasDaLinha(buffer(['curta', 'outra.md'], 40), 1, 40)).toHaveLength(1)
  })

  it('a pasta da linha de cima vale para os nomes de baixo', () => {
    const b = buffer(['Em C:\\app\\docs:', '- UM.md', '- DOIS.md'], 40)
    expect(pastasPorPerto(b, 2, 40, 6)).toEqual(['C:\\app\\docs'])
  })
})
