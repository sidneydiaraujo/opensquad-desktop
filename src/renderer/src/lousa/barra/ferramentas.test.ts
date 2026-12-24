import { describe, expect, it } from 'vitest'
import { GAVETAS } from '../../lateral/gaveta'
import { acaoDaTecla } from '../teclasLousa'
import { BOTOES_GAVETA, criaBloco, ferramentaAtiva, GRUPOS } from './ferramentas'

const todas = GRUPOS.flat()

describe('barra de ferramentas', () => {
  it('tem os quatro grupos do desenho, sem botao repetido', () => {
    expect(GRUPOS.map((g) => g.map((f) => f.id))).toEqual([
      ['novo-quadro'],
      ['selecionar', 'mover'],
      ['sticky', 'texto', 'forma', 'seta', 'frame', 'templates', 'lista'],
      ['desfazer', 'refazer', 'procurar', 'atalhos'],
    ])
    expect(new Set(todas.map((f) => f.id)).size).toBe(todas.length)
  })
  it('so o modo atual fica aceso', () => {
    expect(ferramentaAtiva('mover', 'mover')).toBe(true)
    expect(ferramentaAtiva('selecionar', 'mover')).toBe(false)
    expect(ferramentaAtiva('selecionar', 'selecionar')).toBe(true)
    expect(ferramentaAtiva('sticky', 'selecionar')).toBe(false)
  })
  it('ferramenta de criar armada: so ela fica acesa, o modo apaga', () => {
    expect(ferramentaAtiva('forma', 'mover', 'forma')).toBe(true)
    expect(ferramentaAtiva('mover', 'mover', 'forma')).toBe(false)
    expect(ferramentaAtiva('texto', 'mover', 'forma')).toBe(false)
    expect(ferramentaAtiva('mover', 'mover', null)).toBe(true)
  })
  it('os do meio armam o desenho (blocos e seta); os outros nao', () => {
    expect(todas.filter((f) => criaBloco(f.id)).map((f) => f.id)).toEqual(['sticky', 'texto', 'forma', 'seta', 'frame'])
  })
  it('o novo quadro e o primeiro botao, nao acende como modo nem arma ferramenta, e a dica ensina o duplo clique', () => {
    expect(todas[0]?.id).toBe('novo-quadro')
    expect(todas[0]?.titulo).toBe('Novo quadro (ou dois cliques na lousa)')
    for (const modo of ['selecionar', 'mover'] as const) expect(ferramentaAtiva('novo-quadro', modo)).toBe(false)
    expect(ferramentaAtiva('novo-quadro', 'mover', 'sticky')).toBe(false)
    expect(criaBloco('novo-quadro')).toBe(false)
  })
  it('nenhuma dica promete atalho de uma letra que ainda nao existe', () => {
    const letra: Record<string, string> = { sticky: 'armarSticky', texto: 'armarTexto', forma: 'armarForma', seta: 'armarSeta', frame: 'armarFrame', selecionar: 'alternarModo', mover: 'alternarModo' }
    for (const f of todas) {
      const tecla = /\(([A-Z])\)/.exec(f.titulo)?.[1]
      const acao = tecla ? acaoDaTecla({ key: tecla.toLowerCase(), ctrlKey: false, metaKey: false, shiftKey: false, altKey: false }) : undefined
      expect(acao).toBe(letra[f.id])
    }
  })
  it('os tres botoes do alto abrem as tres gavetas, na ordem do desenho, cada um com seu nome', () => {
    expect(BOTOES_GAVETA.map((b) => b.gaveta)).toEqual([...GAVETAS])
    expect(new Set(BOTOES_GAVETA.map((b) => b.titulo)).size).toBe(3)
  })
})
