import { describe, expect, it } from 'vitest'
import { FONTES, type Bloco } from '../../../../shared/blocos'
import { andarMenu, corDaTecla, NOME_FONTE, numeroDaCor, ORDEM_FONTES, propsDaBarra, resumoBarra } from './barra'

const base = (id: string) => ({ id, caixa: { x: 0, y: 0, largura: 100, altura: 80 }, z: 0, rev: 0, origem: { de: 'usuario' as const } })
const sticky = (id: string, cor: 'amarelo' | 'rosa' = 'amarelo'): Bloco => ({ ...base(id), tipo: 'sticky', texto: '', cor })
const forma = (id: string, f: 'losango' | 'elipse' = 'losango'): Bloco => ({
  ...base(id), tipo: 'forma', forma: f, texto: '', cor: 'azul', borda: 'verde',
})
const texto = (id: string, tamanho: 'm' | 'g' = 'm'): Bloco => ({ ...base(id), tipo: 'texto', texto: '', tamanho, fonte: 'mono' })
const frame = (id: string): Bloco => ({ ...base(id), tipo: 'frame', titulo: '', cor: 'cinza' })

describe('resumoBarra', () => {
  it('2 stickies da mesma cor: uma cor, fonte manuscrita, sem forma, borda nem tamanho', () => {
    expect(resumoBarra([sticky('a'), sticky('b')])).toEqual({
      cores: ['amarelo'], bordas: null, formas: null, fontes: ['manuscrita'], letras: [14], negritos: [false], vazadas: null,
      cabem: [false], contornos: null,
      alinhamentos: [{ h: 'esquerda', v: 'cima' }],
    })
  })
  it('cores diferentes: as duas, na ordem (vira bolinha mista)', () => {
    expect(resumoBarra([sticky('a', 'rosa'), sticky('b')]).cores).toEqual(['rosa', 'amarelo'])
  })
  it('so formas: forma e borda aparecem', () => {
    const r = resumoBarra([forma('a'), forma('b', 'elipse')])
    expect(r.formas).toEqual(['losango', 'elipse'])
    expect(r.bordas).toEqual(['verde'])
    expect(r.fontes).toEqual(['leitura'])
  })
  it('forma com sticky: borda aparece, o seletor de forma nao', () => {
    const r = resumoBarra([forma('a'), sticky('b')])
    expect(r.formas).toBeNull()
    expect(r.bordas).toEqual(['verde'])
  })
  it('sticky + texto: fonte mista, cor so do sticky, as duas letras', () => {
    const r = resumoBarra([sticky('a'), texto('b')])
    expect(r.cores).toEqual(['amarelo'])
    expect(r.fontes).toEqual(['manuscrita', 'mono'])
    expect(r.letras).toEqual([14, 15])
  })
  it('so textos: a letra em px aparece, cor nao', () => {
    const r = resumoBarra([texto('a'), texto('b', 'g')])
    expect(r.letras).toEqual([15, 20])
    expect(r.cores).toBeNull()
  })
  it('frame tem cor e nao tem fonte; vazio nao mostra nada', () => {
    expect(resumoBarra([frame('a')])).toMatchObject({ cores: ['cinza'], fontes: null })
    expect(resumoBarra([])).toEqual({ cabem: null, contornos: null, cores: null, bordas: null, formas: null, fontes: null, letras: null, negritos: null, vazadas: null, alinhamentos: null })
  })
})

describe('teclas e nomes', () => {
  it('1..9 e 0 dao as 10 cores; outra tecla nao', () => {
    expect(corDaTecla('1')).toBe('amarelo')
    expect(corDaTecla('9')).toBe('branco')
    expect(corDaTecla('0')).toBe('giz')
    expect(corDaTecla('a')).toBeNull()
    expect([0, 8, 9].map(numeroDaCor)).toEqual(['1', '9', '0'])
  })
  it('setas dao a volta no menu; Home e End vao as pontas', () => {
    expect(andarMenu(0, 3, 'ArrowRight')).toBe(1)
    expect(andarMenu(2, 3, 'ArrowDown')).toBe(0)
    expect(andarMenu(0, 3, 'ArrowUp')).toBe(2)
    expect(andarMenu(1, 3, 'End')).toBe(2)
    expect(andarMenu(1, 3, 'Enter')).toBeNull()
    expect(andarMenu(0, 0, 'ArrowRight')).toBeNull()
  })
  it('o menu de fontes tem os 8 papeis, cada um com nome', () => {
    expect([...ORDEM_FONTES].sort()).toEqual([...FONTES].sort())
    for (const f of FONTES) expect(NOME_FONTE[f]).toBeTruthy()
  })
})

describe('propsDaBarra', () => {
  const blocos = [sticky('a'), sticky('b'), texto('c')]
  it('so os blocos selecionados; terminal selecionado nao entra', () => {
    const nos = [
      { id: 'a', type: 'bloco', selected: true },
      { id: 'b', type: 'bloco' },
      { id: 'c', type: 'bloco', selected: true },
      { id: 't', type: 'quadro', selected: true },
    ]
    expect(propsDaBarra(nos, blocos)).toEqual({ blocos: [blocos[0], blocos[2]], arrastando: false })
  })
  it('so terminais selecionados: nenhum bloco (a BarraEnvio segue sozinha)', () => {
    expect(propsDaBarra([{ id: 't', type: 'quadro', selected: true }], blocos).blocos).toEqual([])
  })
  it('arrastando um selecionado esconde a barra', () => {
    expect(propsDaBarra([{ id: 'a', type: 'bloco', selected: true, dragging: true }], blocos).arrastando).toBe(true)
  })
})

describe('resumoBarra: alinhamentos', () => {
  const alinhado = (b: Bloco, alinhar: { h: 'direita'; v: 'baixo' }): Bloco => ({ ...b, alinhar }) as Bloco
  it('todos no padrao do tipo: um so (a barra marca a celula)', () => {
    expect(resumoBarra([sticky('a'), texto('b')]).alinhamentos).toEqual([{ h: 'esquerda', v: 'cima' }])
  })
  it('tipos com padroes diferentes: dois (a barra nao marca nenhuma)', () => {
    expect(resumoBarra([sticky('a'), forma('b')]).alinhamentos).toEqual([{ h: 'esquerda', v: 'cima' }, { h: 'centro', v: 'meio' }])
  })
  it('o campo gravado vence o padrao, tambem no frame', () => {
    expect(resumoBarra([alinhado(frame('a'), { h: 'direita', v: 'baixo' })]).alinhamentos).toEqual([{ h: 'direita', v: 'baixo' }])
  })
})
