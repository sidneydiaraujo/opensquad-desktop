import { describe, expect, it } from 'vitest'
import { ICONES, VIEWBOX, type ElementoIcone } from './icones'

// Sem fs: a tela nao tem tipos do Node. O glob do Vite le os arquivos como texto.
const FONTES = import.meta.glob<string>(['../**/*.tsx', '!../**/*.test.tsx'], {
  query: '?raw',
  import: 'default',
  eager: true,
})
const SPRITE = Object.values(
  import.meta.glob<string>('../../../../docs/discovery/front-novo/proposta-c/index.html', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
)[0]

const mapa: Record<string, readonly ElementoIcone[]> = ICONES

describe('ICONES', () => {
  it('usa a grade 24x24', () => {
    expect(VIEWBOX).toBe(24)
  })

  it('todo icone tem ao menos um elemento, sem atributo vazio ou NaN', () => {
    for (const [nome, elementos] of Object.entries(mapa)) {
      expect(elementos.length, nome).toBeGreaterThan(0)
      for (const el of elementos) {
        for (const [chave, valor] of Object.entries(el)) {
          expect(valor, `${nome}.${chave}`).not.toBeNull()
          expect(valor, `${nome}.${chave}`).not.toBeUndefined()
          if (typeof valor === 'number') expect(Number.isFinite(valor), `${nome}.${chave}`).toBe(true)
          if (typeof valor === 'string') expect(valor.trim(), `${nome}.${chave}`).not.toBe('')
        }
      }
    }
  })

  it('as figuras cabem na grade (circulos, retangulos e linhas)', () => {
    for (const [nome, elementos] of Object.entries(mapa)) {
      for (const el of elementos) {
        if (el.t === 'circle') {
          expect(el.cx - el.r, nome).toBeGreaterThanOrEqual(0)
          expect(el.cx + el.r, nome).toBeLessThanOrEqual(VIEWBOX)
          expect(el.cy - el.r, nome).toBeGreaterThanOrEqual(0)
          expect(el.cy + el.r, nome).toBeLessThanOrEqual(VIEWBOX)
        }
        if (el.t === 'rect') {
          expect(el.x + el.width, nome).toBeLessThanOrEqual(VIEWBOX)
          expect(el.y + el.height, nome).toBeLessThanOrEqual(VIEWBOX)
        }
        if (el.t === 'line') {
          for (const v of [el.x1, el.y1, el.x2, el.y2]) {
            expect(v, nome).toBeGreaterThanOrEqual(0)
            expect(v, nome).toBeLessThanOrEqual(VIEWBOX)
          }
        }
      }
    }
  })

  it('todo nome usado em <Icone nome="..."> existe no mapa', () => {
    const usados = new Set<string>()
    expect(Object.keys(FONTES).length).toBeGreaterThan(20)
    for (const texto of Object.values(FONTES)) {
      for (const m of texto.matchAll(/<Icone\b[^>]*?\bnome=(?:"([^"]+)"|\{?'([^']+)'\}?)/g)) {
        usados.add(m[1] ?? m[2] ?? '')
      }
    }
    for (const nome of usados) expect(Object.keys(mapa), nome).toContain(nome)
  })

  it('traz todos os ids i-* do sprite do prototipo', () => {
    expect(SPRITE).toBeDefined()
    const html = SPRITE ?? ''
    const ids = [...html.matchAll(/<symbol id="i-([a-z0-9-]+)"/g)].map((m) => m[1] ?? '')
    expect(ids.length).toBeGreaterThan(50)
    for (const id of ids) expect(Object.keys(mapa), id).toContain(id)
  })
})
