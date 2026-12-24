import { describe, expect, it } from 'vitest'
import type { Bloco, Conector, DocumentoBlocos, OrigemBloco } from '../../../shared/blocos'
import { conectorPadrao } from '../../../shared/blocos/conector'
import { aplicarOps } from '../../../shared/blocos/ops'
import type { RespostaAplicar } from '../../../shared/ipcBlocos'
import { LIMITE_ATUALIZAR, planejarAtualizacao, respostaDaAtualizacao, type ItemAtualizar } from './atualizar'

const meu: OrigemBloco = { de: 'agente', quadroId: 'a1', lote: 'l_abcdefghij' }
const outro: OrigemBloco = { de: 'agente', quadroId: 'a2', lote: 'l_bbbbbbbbbb' }
const usuario: OrigemBloco = { de: 'usuario' }
const sticky = (id: string, origem: OrigemBloco, rev = 0): Bloco => ({
  id, caixa: { x: 0, y: 0, largura: 200, altura: 200 }, z: 0, rev, origem, tipo: 'sticky', texto: `texto de ${id}`, cor: 'amarelo',
})
const aoQuadro = (id: string, bloco: string): Conector => conectorPadrao(id, { tipo: 'quadro', id: 'a1' }, { tipo: 'bloco', id: bloco })
// o do usuario e o do outro agente estao ligados ao quadro a1 (no alcance); b_longe nao
const DOC: DocumentoBlocos = {
  versao: 1,
  blocos: [sticky('b_meu', meu, 3), sticky('b_usuario', usuario), sticky('b_outro', outro), sticky('b_longe', usuario)],
  conectores: [aoQuadro('c1', 'b_usuario'), aoQuadro('c2', 'b_outro')],
}

function rodar(itens: ItemAtualizar[], doc = DOC): { texto: string; depois: DocumentoBlocos } {
  const p = planejarAtualizacao(doc, 'a1', itens)
  if (!p.ok) throw new Error(p.erro)
  const ap = aplicarOps(doc, p.ops)
  const r: RespostaAplicar = { inversas: ap.inversas, recusadas: ap.recusadas }
  return { texto: respostaDaAtualizacao(itens, p, r, ap.doc), depois: ap.doc }
}

describe('planejarAtualizacao', () => {
  it('muda o texto do bloco que o agente criou e devolve a rev nova', () => {
    const { texto, depois } = rodar([{ id: 'b_meu', rev: 3, texto: 'novo' }])
    expect(texto).toContain('b_meu: ok (rev 4)')
    expect(depois.blocos.find((b) => b.id === 'b_meu')).toMatchObject({ texto: 'novo', rev: 4 })
  })

  it('bloco do usuário é recusado com "crie um bloco novo ligado a ele"', () => {
    const p = planejarAtualizacao(DOC, 'a1', [{ id: 'b_usuario', rev: 0, texto: 'x' }])
    expect(p.ok && p.ops).toEqual([])
    expect(rodar([{ id: 'b_usuario', rev: 0, texto: 'x' }]).texto).toContain('recusado: bloco do usuário; crie um bloco novo ligado a ele')
  })

  it('bloco de outro agente é recusado', () => {
    expect(rodar([{ id: 'b_outro', rev: 0, texto: 'x' }]).texto).toContain('recusado: bloco de outro agente')
  })

  it('rev velha devolve o texto atual, sem op nenhuma', () => {
    const p = planejarAtualizacao(DOC, 'a1', [{ id: 'b_meu', rev: 1, texto: 'x', x: 50 }])
    expect(p.ok && p.ops).toEqual([])
    expect(rodar([{ id: 'b_meu', rev: 1, texto: 'x' }]).texto).toContain('rev velha (a atual é 3); o texto atual é "texto de b_meu"')
  })

  it('rev velha que só aparece no aplicar também devolve o texto atual', () => {
    const p = planejarAtualizacao(DOC, 'a1', [{ id: 'b_meu', rev: 3, texto: 'x' }])
    if (!p.ok) throw new Error(p.erro)
    const mudado = { ...DOC, blocos: DOC.blocos.map((b) => (b.id === 'b_meu' ? { ...b, rev: 5, texto: 'outro' } : b)) as Bloco[] }
    const ap = aplicarOps(mudado, p.ops)
    const texto = respostaDaAtualizacao([{ id: 'b_meu', rev: 3, texto: 'x' }], p, { inversas: [], recusadas: ap.recusadas }, ap.doc)
    expect(texto).toContain('rev velha (a atual é 5); o texto atual é "outro"')
  })

  it('a caixa vira mover, com lado mínimo e coordenadas absolutas', () => {
    const p = planejarAtualizacao(DOC, 'a1', [{ id: 'b_meu', rev: 3, x: 500.4, largura: 2 }])
    expect(p.ok && p.ops).toEqual([{ op: 'mover', caixas: [{ id: 'b_meu', caixa: { x: 500, y: 0, largura: 8, altura: 200 } }] }])
  })

  it('o campo que o tipo não tem é ignorado e dito na resposta', () => {
    const p = planejarAtualizacao(DOC, 'a1', [{ id: 'b_meu', rev: 3, cor: 'azul', tamanho: 'g' }])
    expect(p.ok && p.ops).toEqual([{ op: 'atualizar', id: 'b_meu', revBase: 3, campos: { cor: 'azul' } }])
    expect(rodar([{ id: 'b_meu', rev: 3, cor: 'azul', tamanho: 'g' }]).texto).toContain('ok (rev 4); ignorei tamanho')
    expect(rodar([{ id: 'b_meu', rev: 3, tamanho: 'g' }]).texto).toContain('nada para mudar (o sticky não tem tamanho)')
  })

  it('id fora do alcance ou inexistente diz que não existe', () => {
    const { texto } = rodar([{ id: 'b_longe', rev: 0, texto: 'x' }, { id: 'b_nada', rev: 0, texto: 'x' }])
    expect(texto).toContain('b_longe: não existe ou está fora do seu alcance')
    expect(texto).toContain('b_nada: não existe ou está fora do seu alcance')
  })

  it('o texto perde os controles e é cortado no teto do tipo', () => {
    const p = planejarAtualizacao(DOC, 'a1', [{ id: 'b_meu', rev: 3, texto: `a\u001b[31mb${'x'.repeat(2000)}` }])
    const op = p.ok ? p.ops[0] : undefined
    const t = op?.op === 'atualizar' ? (op.campos.texto ?? '') : ''
    expect(t.startsWith('a[31mb')).toBe(true)
    expect(t).toHaveLength(1000)
  })

  it('id repetido e limite de itens', () => {
    expect(rodar([{ id: 'b_meu', rev: 3, texto: 'a' }, { id: 'b_meu', rev: 3, texto: 'b' }]).texto).toContain('aparece duas vezes')
    const muitos = Array.from({ length: LIMITE_ATUALIZAR + 1 }, () => ({ id: 'b_meu', rev: 3 }))
    expect(planejarAtualizacao(DOC, 'a1', muitos)).toMatchObject({ ok: false })
    expect(planejarAtualizacao(DOC, 'a1', [])).toMatchObject({ ok: false })
  })

  it('documento só de leitura: cada item "não aplicado" e o aviso no fim', () => {
    const itens = [{ id: 'b_meu', rev: 3, texto: 'x' }]
    const p = planejarAtualizacao(DOC, 'a1', itens)
    if (!p.ok) throw new Error(p.erro)
    const r: RespostaAplicar = { inversas: [], recusadas: [{ indice: 0, motivo: 'limite' }], aviso: 'A lousa está só de leitura.' }
    const texto = respostaDaAtualizacao(itens, p, r, DOC)
    expect(texto).toContain('b_meu: não aplicado.')
    expect(texto.endsWith('A lousa está só de leitura.')).toBe(true)
  })
})

describe('planejarAtualizacao: alinhar (T43.1)', () => {
  it('o agente alinha o texto de um bloco dele; a inversa leva o padrao do tipo', () => {
    const { texto, depois } = rodar([{ id: 'b_meu', rev: 3, alinhar: { h: 'centro', v: 'baixo' } }])
    expect(texto).toContain('b_meu: ok (rev 4)')
    expect(depois.blocos.find((b) => b.id === 'b_meu')).toMatchObject({ alinhar: { h: 'centro', v: 'baixo' } })
    const p = planejarAtualizacao(DOC, 'a1', [{ id: 'b_meu', rev: 3, alinhar: { h: 'centro', v: 'baixo' } }])
    if (!p.ok) throw new Error(p.erro)
    expect(aplicarOps(DOC, p.ops).inversas).toEqual([
      { op: 'atualizar', id: 'b_meu', revBase: 4, campos: { alinhar: { h: 'esquerda', v: 'cima' } } },
    ])
  })
})

describe('Fatia 53', () => {
  it('muda letra, negrito e etiquetas', () => {
    const { depois } = rodar([{ id: 'b_meu', rev: 3, letra: 28, negrito: true, etiquetas: ['feito'] }])
    expect(depois.blocos[0]).toMatchObject({ escala: 2, negrito: true, etiquetas: ['feito'], rev: 4 })
  })
  it('bloco que o usuario travou e recusado', () => {
    const travado = { ...DOC, blocos: DOC.blocos.map((b) => (b.id === 'b_meu' ? { ...b, travado: true } : b)) }
    expect(rodar([{ id: 'b_meu', rev: 3, texto: 'x' }], travado).texto).toContain('o usuário travou')
  })
})
