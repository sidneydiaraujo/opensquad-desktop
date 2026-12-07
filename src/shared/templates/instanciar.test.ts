import { describe, expect, it } from 'vitest'
import { instanciar, tamanhoDo } from './instanciar'
import type { Template } from './tipo'

const molde: Template = {
  id: 'teste',
  nome: 'Teste',
  categoria: 'planejar',
  resumo: '2 frames · 2 cartões',
  perguntas: ['Primeira?', 'Segunda?'],
  blocos: [
    { chave: 'dentro', tipo: 'frame', titulo: 'Dentro', cor: 'cinza', caixa: { x: 20, y: 40, largura: 300, altura: 200 }, frame: 'fora' },
    { chave: 'a', tipo: 'sticky', texto: 'A', cor: 'amarelo', caixa: { x: 40, y: 80, largura: 100, altura: 100 }, frame: 'dentro' },
    { chave: 'fora', tipo: 'frame', titulo: 'Fora', cor: 'giz', caixa: { x: 0, y: 0, largura: 700, altura: 300 } },
    { chave: 'b', tipo: 'forma', forma: 'elipse', texto: 'B', cor: 'azul', borda: 'azul', caixa: { x: 400, y: 80, largura: 120, altura: 80.4 }, frame: 'fora' },
  ],
  ligacoes: [{ de: 'a', para: 'b', rotulo: 'sim' }],
}

const sequencia = (): (() => string) => {
  let n = 0
  return () => `b_${++n}`
}

describe('tamanhoDo', () => {
  it('a caixa que cobre todos os blocos a partir do canto', () => {
    expect(tamanhoDo(molde)).toEqual({ largura: 700, altura: 300 })
  })
})

describe('instanciar', () => {
  const r = instanciar(molde, { x: 1000, y: -50 }, { menor: -3, maior: 10 }, sequencia())
  const porTexto = (t: string) => r.blocos.find((b) => ('texto' in b ? b.texto : b.titulo) === t)!

  it('ids novos e unicos, um por bloco e por ligacao', () => {
    const ids = [...r.blocos.map((b) => b.id), ...r.conectores.map((c) => c.id)]
    expect(new Set(ids).size).toBe(5)
    const outra = instanciar(molde, { x: 0, y: 0 }, { menor: 0, maior: 0 })
    expect(outra.blocos.some((b) => ids.includes(b.id))).toBe(false)
  })

  it('posicao absoluta (canto + molde), arredondada', () => {
    expect(porTexto('A').caixa).toEqual({ x: 1040, y: 30, largura: 100, altura: 100 })
    expect(porTexto('Fora').caixa).toEqual({ x: 1000, y: -50, largura: 700, altura: 300 })
  })

  it('origem template, rev 0, e a chave e o frame do molde nao vazam', () => {
    for (const b of r.blocos) {
      expect(b.origem).toEqual({ de: 'template', templateId: 'teste' })
      expect(b.rev).toBe(0)
      expect(b).not.toHaveProperty('chave')
      expect(b).not.toHaveProperty('frame')
    }
  })

  it('frames abaixo de tudo, o maior mais embaixo; o resto acima de tudo', () => {
    expect(porTexto('Fora').z).toBeLessThan(porTexto('Dentro').z)
    expect(porTexto('Dentro').z).toBeLessThan(-3)
    expect(porTexto('A').z).toBeGreaterThan(10)
    expect(porTexto('B').z).toBeGreaterThan(10)
    expect(porTexto('A').z).not.toBe(porTexto('B').z)
  })

  it('as setas ligam os ids novos, cheias, com o rotulo do molde', () => {
    const c = r.conectores[0]!
    expect(c.de).toEqual({ tipo: 'bloco', id: porTexto('A').id })
    expect(c.para).toEqual({ tipo: 'bloco', id: porTexto('B').id })
    expect(c.rotulo).toBe('sim')
    expect(c.traco).toBe('cheio')
    expect(c.origem).toEqual({ de: 'template', templateId: 'teste' })
  })
})
