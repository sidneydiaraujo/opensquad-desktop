import { describe, expect, it, vi } from 'vitest'
import { enderecoDaPrevia, visaoDe } from '../../shared/previa'
import { alvoDaPrevia, LIMITE_PREVIA, navegacaoDaPrevia, responderPrevia, type DepsPrevia } from './previa'

const deps = (extra: Partial<DepsPrevia> = {}): DepsPrevia => ({
  caminho: (_r, relativo) => `C:/repo/${relativo}`,
  tamanho: () => 10,
  ler: () => Promise.resolve(new TextEncoder().encode('<p>olá</p>')),
  ...extra,
})

describe('visaoDe', () => {
  it('cada tipo tem o seu jeito de aparecer; o resto e codigo', () => {
    expect(['a/P.HTML', 'x.svg', 'package.json', 'b.csv', 'r.md', 'src/app.ts', 'Dockerfile', 'json'].map(visaoDe)).toEqual([
      'pagina', 'imagem', 'json', 'tabela', 'markdown', 'codigo', 'codigo', 'json',
    ])
  })
})

describe('alvoDaPrevia', () => {
  it('ida e volta com acento, espaco, # e ?', () => {
    const endereco = enderecoDaPrevia('r1', 'telas novas/opção #1?.html', 3)
    expect(alvoDaPrevia(endereco)).toEqual({ repoId: 'r1', relativo: 'telas novas/opção #1?.html', tipo: 'text/html' })
  })

  it('recusa escondido, extensao fora da lista, barra disfarcada e outro esquema', () => {
    for (const ruim of [
      'previa://r1/.env', 'previa://r1/.git/logo.png', 'previa://r1/a/.segredo.js', 'previa://r1/dados.json', 'previa://r1/chave.pem',
      'previa://r1/', 'previa://r1/..%5C..%5Cx.html', 'previa://r1/a%2F..%2F..%2Fx.html', 'previa://r1/C:/x.html', 'previa://r1/x.constructor',
      'file:///C:/x.html', 'nada',
    ]) expect(alvoDaPrevia(ruim), ruim).toBeNull()
    // o proprio endereco resolve o ".." antes de chegar: nunca passa da raiz
    expect(alvoDaPrevia('previa://r1/a/../../x.html')?.relativo).toBe('x.html')
  })
})

describe('responderPrevia', () => {
  it('entrega com o tipo certo; o charset da pagina vale mais', async () => {
    const r = await responderPrevia('previa://r1/a.html', deps())
    expect([r.status, r.headers.get('content-type'), await r.text()]).toEqual([200, 'text/html; charset=utf-8', '<p>olá</p>'])
    expect(r.headers.get('content-security-policy')).toMatch(/^connect-src http: https:/)
    const antiga = deps({ ler: () => Promise.resolve(new TextEncoder().encode('<meta charset="windows-1252">')) })
    expect((await responderPrevia('previa://r1/a.html', antiga)).headers.get('content-type')).toBe('text/html')
  })

  it('fora da pasta 403, sumido 404, grande 413, sem ler o disco', async () => {
    const ler = vi.fn(() => Promise.resolve(new Uint8Array()))
    const fora = deps({ ler, caminho: () => { throw new Error('Arquivo fora da pasta') } })
    expect((await responderPrevia('previa://r1/a.html', fora)).status).toBe(403)
    expect((await responderPrevia('previa://r1/a.html', deps({ ler, tamanho: () => null }))).status).toBe(404)
    expect((await responderPrevia('previa://r1/a.html', deps({ ler, tamanho: () => LIMITE_PREVIA + 1 }))).status).toBe(413)
    expect((await responderPrevia('previa://r1/.env', deps({ ler }))).status).toBe(403)
    expect(ler).not.toHaveBeenCalled()
  })
})

describe('navegacaoDaPrevia', () => {
  it('a janela do app nunca vira uma pagina; o leitor anda na previa e manda link para fora', () => {
    expect(navegacaoDaPrevia('previa://r1/a.html', 0)).toBe('recusar')
    expect(navegacaoDaPrevia('previa://r1/b.html', 1)).toBe('deixar')
    expect(navegacaoDaPrevia('https://exemplo.com', 1)).toBe('fora')
    expect(navegacaoDaPrevia('https://exemplo.com/video', 2)).toBe('deixar')
    for (const nivel of [0, 1, 2] as const) {
      expect(navegacaoDaPrevia('file:///C:/app/index.html', nivel)).toBe('recusar')
      expect(navegacaoDaPrevia('javascript:alert(1)', nivel)).toBe('recusar')
    }
  })
})
