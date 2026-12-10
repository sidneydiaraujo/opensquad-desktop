import { describe, expect, it } from 'vitest'
import { ALINHAR_H, ALINHAR_V, type Alinhamento, type Bloco } from '../../../../shared/blocos'
import {
  alinhamentoDe,
  alinhamentosDe,
  andarGrade,
  CELULAS,
  estiloDoAlinhamento,
  estiloDoCampo,
  estiloDoTexto,
  estiloDoTituloFrame,
  rotuloAlinhamento,
} from './alinhar'

const base = (id: string) => ({ id, caixa: { x: 0, y: 0, largura: 100, altura: 80 }, z: 0, rev: 0, origem: { de: 'usuario' as const } })
const sticky = (alinhar?: Alinhamento): Bloco => ({ ...base('s'), tipo: 'sticky', texto: '', cor: 'amarelo', ...(alinhar ? { alinhar } : {}) })
const forma = (alinhar?: Alinhamento): Bloco => ({
  ...base('f'), tipo: 'forma', forma: 'elipse', texto: '', cor: 'azul', borda: 'azul', ...(alinhar ? { alinhar } : {}),
})
const texto = (alinhar?: Alinhamento): Bloco => ({ ...base('t'), tipo: 'texto', texto: '', tamanho: 'm', ...(alinhar ? { alinhar } : {}) })
const frame = (alinhar?: Alinhamento): Bloco => ({ ...base('r'), tipo: 'frame', titulo: '', cor: 'cinza', ...(alinhar ? { alinhar } : {}) })

describe('alinhamentoDe: o padrao de cada tipo e o campo gravado', () => {
  it('sem o campo: texto e sticky em cima a esquerda, forma no centro e no meio, frame como hoje', () => {
    expect(alinhamentoDe(texto())).toEqual({ h: 'esquerda', v: 'cima' })
    expect(alinhamentoDe(sticky())).toEqual({ h: 'esquerda', v: 'cima' })
    expect(alinhamentoDe(forma())).toEqual({ h: 'centro', v: 'meio' })
    expect(alinhamentoDe(frame())).toEqual({ h: 'esquerda', v: 'cima' })
  })
  it('com o campo, vale o campo em qualquer tipo', () => {
    const a: Alinhamento = { h: 'direita', v: 'baixo' }
    for (const b of [texto(a), sticky(a), forma(a), frame(a)]) expect(alinhamentoDe(b)).toEqual(a)
  })
})

describe('estiloDoAlinhamento: as 9 posicoes', () => {
  const h = { esquerda: 'left', centro: 'center', direita: 'right' }
  const v = { cima: 'safe flex-start', meio: 'safe center', baixo: 'safe flex-end' }
  it.each(CELULAS.map((c) => [c.v, c.h, c] as const))('%s, %s', (_v, _h, c) => {
    expect(estiloDoAlinhamento(c)).toEqual({ display: 'flex', flexDirection: 'column', justifyContent: v[c.v], textAlign: h[c.h] })
  })
  it('a grade tem 9 celulas, sem repetir, na ordem das linhas', () => {
    expect(CELULAS).toHaveLength(9)
    expect(new Set(CELULAS.map((c) => `${c.v}/${c.h}`)).size).toBe(9)
    expect(CELULAS[0]).toEqual({ h: 'esquerda', v: 'cima' })
    expect(CELULAS[4]).toEqual({ h: 'centro', v: 'meio' })
    expect(CELULAS[8]).toEqual({ h: 'direita', v: 'baixo' })
    expect(ALINHAR_H).toHaveLength(3)
    expect(ALINHAR_V).toHaveLength(3)
  })
  it('sem o campo no bloco nao ha estilo (fica a classe de hoje); com ele, o estilo do campo', () => {
    expect(estiloDoTexto(forma())).toBeUndefined()
    expect(estiloDoTexto(texto({ h: 'direita', v: 'baixo' }))).toEqual(estiloDoAlinhamento({ h: 'direita', v: 'baixo' }))
  })
  it('na edicao so a horizontal vale', () => {
    expect(estiloDoCampo(estiloDoAlinhamento({ h: 'centro', v: 'baixo' }))).toEqual({ textAlign: 'center' })
    expect(estiloDoCampo(undefined)).toBeUndefined()
  })
})

describe('estiloDoTituloFrame', () => {
  it('em cima a esquerda: acima da borda, como sempre foi', () => {
    expect(estiloDoTituloFrame({ h: 'esquerda', v: 'cima' })).toMatchObject({
      left: 6, right: 'auto', bottom: '100%', top: 'auto', marginBottom: 4, transform: 'translate(0, 0)',
    })
  })
  it('no meio e no centro: em cima da borda, centrado, com fundo', () => {
    expect(estiloDoTituloFrame({ h: 'centro', v: 'meio' })).toMatchObject({
      left: '50%', right: 'auto', top: 0, bottom: 'auto', transform: 'translate(-50%, -50%)', background: 'var(--papel)',
    })
  })
  it('embaixo a direita: abaixo da caixa, encostado a direita', () => {
    expect(estiloDoTituloFrame({ h: 'direita', v: 'baixo' })).toMatchObject({
      left: 'auto', right: 6, top: '100%', bottom: 'auto', marginTop: 4, marginBottom: 0, background: undefined,
    })
  })
})

describe('selecao e grade', () => {
  it('alinhamentosDe: iguais viram um so; misto traz os dois na ordem; o padrao conta', () => {
    expect(alinhamentosDe([sticky(), texto()])).toEqual([{ h: 'esquerda', v: 'cima' }])
    expect(alinhamentosDe([forma(), sticky({ h: 'esquerda', v: 'cima' })])).toEqual([
      { h: 'centro', v: 'meio' },
      { h: 'esquerda', v: 'cima' },
    ])
    expect(alinhamentosDe([])).toEqual([])
  })
  it('rotulos em portugues', () => {
    expect(rotuloAlinhamento({ h: 'direita', v: 'baixo' })).toBe('Embaixo, à direita')
    expect(rotuloAlinhamento({ h: 'centro', v: 'meio' })).toBe('No meio, no centro')
  })
  it('setas andam na grade e param nas bordas; Home e End vao as pontas; outra tecla nao anda', () => {
    expect(andarGrade(4, 'ArrowRight')).toBe(5)
    expect(andarGrade(5, 'ArrowRight')).toBe(5)
    expect(andarGrade(4, 'ArrowUp')).toBe(1)
    expect(andarGrade(1, 'ArrowUp')).toBe(1)
    expect(andarGrade(4, 'ArrowDown')).toBe(7)
    expect(andarGrade(7, 'ArrowDown')).toBe(7)
    expect(andarGrade(3, 'ArrowLeft')).toBe(3)
    expect(andarGrade(4, 'ArrowLeft')).toBe(3)
    expect(andarGrade(4, 'Home')).toBe(0)
    expect(andarGrade(4, 'End')).toBe(8)
    expect(andarGrade(4, 'a')).toBeNull()
  })
})
