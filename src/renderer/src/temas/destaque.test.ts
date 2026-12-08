// Prova da cor de destaque (F2). Valores do prototipo (proposta-c/app.js, `CORES`, claro / escuro); o unico
// que mudou em relacao a ele esta na tabela `PROTOTIPO` (turquesa claro, F1a) e no topo de destaque.ts.
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  aplicarDestaque,
  aplicarTema,
  destaqueAtualNome,
  temaAtual,
  trocarDestaque,
} from './aplicar'
import { CLARO } from './claro'
import { PARES_CONTRASTE, TEMAS_NOMES, TOKENS_COR, type NomeTema, type Tema } from './contrato'
import { razaoDeContraste } from './contraste'
import {
  DESTAQUE_PADRAO,
  DESTAQUES,
  DESTAQUES_NOMES,
  destaqueValido,
  TOKENS_DESTAQUE,
  tonsDoDestaque,
} from './destaque'
import { ESCURO } from './escuro'

const TEMAS: Record<NomeTema, Tema> = { claro: CLARO, escuro: ESCURO }
const MARCA = new Set<string>(TOKENS_DESTAQUE)

/** O que o prototipo dava (claro, escuro). So o turquesa claro difere do contrato: #0E8F9B virou #0D838E. */
const PROTOTIPO = {
  turquesa: ['#0E8F9B', '#2CC5D2'],
  azul: ['#2D5FD3', '#7FA0FF'],
  roxo: ['#6A4FF0', '#A08FFF'],
  rosa: ['#C2367A', '#F07AB0'],
  verde: ['#1C7F4F', '#5FCF94'],
  grafite: ['#2B2D35', '#D9D7D0'],
} as const
const DESVIOS = { 'turquesa claro': '#0D838E' } as const

describe('os seis destaques', () => {
  it('sao seis, o padrao e o turquesa, e cada um tem os tres tons nos dois temas', () => {
    expect(DESTAQUES_NOMES).toEqual(['turquesa', 'azul', 'roxo', 'rosa', 'verde', 'grafite'])
    expect(DESTAQUE_PADRAO).toBe('turquesa')
    for (const nome of DESTAQUES_NOMES) {
      for (const tema of TEMAS_NOMES) {
        const tons = DESTAQUES[nome][tema]
        expect(Object.keys(tons).sort(), `${nome} ${tema}`).toEqual([...TOKENS_DESTAQUE].sort())
        for (const valor of Object.values(tons)) {
          expect(valor).toMatch(/^#[0-9A-F]{6}$/)
          expect(valor).not.toMatch(/#D97757/i)
        }
      }
    }
  })

  it('a marca e igual ao prototipo, salvo o desvio anotado no topo do arquivo', () => {
    for (const nome of DESTAQUES_NOMES) {
      const [claro, escuro] = PROTOTIPO[nome]
      const desvioClaro = DESVIOS[`${nome} claro` as keyof typeof DESVIOS] as string | undefined
      expect(DESTAQUES[nome].claro.marca, `${nome} claro`).toBe(desvioClaro ?? claro)
      expect(DESTAQUES[nome].escuro.marca, `${nome} escuro`).toBe(escuro)
    }
  })

  it('o turquesa e o que claro.ts e escuro.ts ja traziam (a marca padrao nao se perde)', () => {
    for (const tema of TEMAS_NOMES) {
      for (const token of TOKENS_DESTAQUE) {
        expect(TEMAS[tema][token], `${tema} ${token}`).toBe(DESTAQUES.turquesa[tema][token])
      }
    }
  })

  it('destaqueValido so aceita o nome exato', () => {
    expect(destaqueValido('roxo')).toBe('roxo')
    for (const ruim of [null, undefined, '', 'Roxo', 'coral', '{"cor":"roxo"}']) expect(destaqueValido(ruim), String(ruim)).toBeNull()
  })
})

describe('contraste dos destaques (as 12 combinacoes)', () => {
  for (const nome of DESTAQUES_NOMES) {
    for (const tema of TEMAS_NOMES) {
      const tons = tonsDoDestaque(nome, tema)
      it(`${nome} ${tema}: texto da marca sobre a marca e sobre o hover >= 4,5`, () => {
        expect(razaoDeContraste(tons['marca-tx'], tons.marca), 'sobre a marca').toBeGreaterThanOrEqual(4.5)
        expect(razaoDeContraste(tons['marca-tx'], tons['marca-hover']), 'sobre o hover').toBeGreaterThanOrEqual(4.5)
      })

      // todo par do contrato que usa um token da marca (marca como texto no papel, como contorno no chao...)
      it(`${nome} ${tema}: todo par do contrato com a marca passa`, () => {
        const completo: Tema = { ...TEMAS[tema], ...tons }
        const dela = PARES_CONTRASTE.filter((p) => MARCA.has(p.texto) || MARCA.has(p.fundo))
        expect(dela.length).toBeGreaterThan(0)
        for (const par of dela) {
          const razao = razaoDeContraste(completo[par.texto], completo[par.fundo], completo[par.sobre ?? 'chao'])
          expect(razao, `${par.texto} sobre ${par.fundo}: ${razao.toFixed(2)}`).toBeGreaterThanOrEqual(par.minimo)
        }
      })
    }
  }
})

/** Um `<html>` de mentira: so guarda as variaveis que `aplicar.ts` escreve. */
function alvoDeTeste(): { el: HTMLElement; vars: Map<string, string> } {
  const vars = new Map<string, string>()
  const el = {
    style: { colorScheme: '', setProperty: (k: string, v: string) => void vars.set(k, v) },
    dataset: {} as Record<string, string>,
  } as unknown as HTMLElement
  return { el, vars }
}

describe('aplicar o destaque', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('troca so a marca; cor de estado e todo o resto do tema ficam como estao', () => {
    const base = alvoDeTeste()
    aplicarDestaque('turquesa', base.el)
    aplicarTema('claro', base.el)
    const antes = new Map(base.vars)
    aplicarDestaque('roxo', base.el)
    for (const [token, valor] of base.vars) {
      if (MARCA.has(token.slice(2))) continue
      expect(valor, token).toBe(antes.get(token))
    }
    expect(base.vars.get('--marca')).toBe('#6A4FF0')
    expect(base.vars.get('--marca-hover')).toBe(DESTAQUES.roxo.claro['marca-hover'])
    expect(base.vars.get('--marca-tx')).toBe('#FFFFFF')
    expect(base.el.dataset.destaque).toBe('roxo')
    expect(destaqueAtualNome()).toBe('roxo')
    for (const estado of ['trab', 'esp', 'ok', 'perigo']) expect(base.vars.get(`--${estado}`)).toBe(CLARO[estado as keyof Tema])
  })

  it('trocar o tema reaplica o destaque no tom do tema novo', () => {
    const a = alvoDeTeste()
    aplicarDestaque('rosa', a.el)
    aplicarTema('claro', a.el)
    expect(a.vars.get('--marca')).toBe('#C2367A')
    aplicarTema('escuro', a.el)
    expect(a.vars.get('--marca')).toBe('#F07AB0')
    expect(a.vars.get('--marca-tx')).toBe('#0D1416')
    // todo token de cor continua escrito
    for (const token of TOKENS_COR) expect(a.vars.has(`--${token}`), token).toBe(true)
    aplicarDestaque('turquesa', a.el)
  })

  it('trocarDestaque sem armazenamento nao lanca e pinta o <html>', () => {
    const a = alvoDeTeste()
    vi.stubGlobal('document', { documentElement: a.el })
    expect(() => trocarDestaque('verde')).not.toThrow()
    expect(destaqueAtualNome()).toBe('verde')
    expect(a.vars.get('--marca')).toBe(DESTAQUES.verde[temaAtual()].marca)
    aplicarDestaque('turquesa', a.el)
  })
})
