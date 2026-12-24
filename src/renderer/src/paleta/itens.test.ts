import { describe, expect, it } from 'vitest'
import type { Quadro, Repo } from '../../../shared/model'
import { agruparItens, itemDeArquivo, itensDeAcao, itensDeMensagem, itensDeVista, itensLocais, type ItemPaleta } from './itens'

const caixa = { x: 0, y: 0, largura: 1, altura: 1 }
const repos: Repo[] = [
  { id: 'r1', nome: 'lousa-ia', caminho: 'C:\\p\\lousa-ia', perfilPadraoId: 'pessoal' },
  { id: 'r2', nome: 'gestao', caminho: 'C:\\e\\gestao', perfilPadraoId: 'principal' },
]
const quadros: Quadro[] = [
  { id: 'q1', repoId: 'r1', perfilId: 'pessoal', tipo: 'agente', titulo: 'Claude 1', caixa },
  { id: 'q2', repoId: 'r2', perfilId: 'principal', tipo: 'terminal', titulo: 'Terminal 1', caixa },
]
const perfis = [
  { id: 'pessoal', nome: 'Pessoal' },
  { id: 'principal', nome: 'Empresa' },
]

describe('itensLocais', () => {
  it('sem texto: quadros primeiro, depois pastas (a mais recente antes)', () => {
    expect(itensLocais(repos, quadros, perfis, '').map((i) => i.titulo)).toEqual([
      'lousa-ia · Claude 1',
      'gestao · Terminal 1',
      'Novo quadro em gestao',
      'Novo quadro em lousa-ia',
    ])
  })

  it('filtra pelo texto, inclusive pelo nome da conta', () => {
    expect(itensLocais(repos, quadros, perfis, 'gest').map((i) => i.chave)).toEqual(['q:q2', 'p:r2'])
    expect(itensLocais(repos, quadros, perfis, 'empresa').map((i) => i.chave)).toEqual(['q:q2'])
  })
})

describe('itemDeArquivo', () => {
  it('nome em destaque e a pasta no detalhe', () => {
    expect(itemDeArquivo({ repoId: 'r1', relativo: 'docs/plano/fatia-12.md' }, repos)).toMatchObject({
      tipo: 'arquivo',
      titulo: 'fatia-12.md',
      detalhe: 'lousa-ia / docs / plano',
    })
  })
})

describe('itensDeMensagem', () => {
  const mensagens = ['Rode os testes', 'Faça commit']

  it('sem texto: todas, na ordem guardada, como "Mandar: …"', () => {
    expect(itensDeMensagem(mensagens, '').map((i) => i.titulo)).toEqual(['Mandar: Rode os testes', 'Mandar: Faça commit'])
  })

  it('filtra pelo texto da frase e casa com "mandar"', () => {
    expect(itensDeMensagem(mensagens, 'commit').map((i) => i.titulo)).toEqual(['Mandar: Faça commit'])
    expect(itensDeMensagem(mensagens, 'mandar')).toHaveLength(2)
  })
})

describe('itensDeAcao', () => {
  it('so quando a consulta casa; "Nova nota" saiu (T38.7), "Novo texto" fica', () => {
    expect(itensDeAcao('')).toEqual([])
    expect(itensDeAcao('nota').map((i) => i.tipo)).toEqual([])
    expect(itensDeAcao('novo texto').map((i) => i.chave)).toContain('acao:bloco:texto')
    expect(itensDeAcao('zzz')).toEqual([])
  })

  it('tela limpa e a escolha do que aparece (Fatia 54)', () => {
    expect(itensDeAcao('tela limpa').map((i) => i.tipo)).toEqual(['telaLimpa'])
    expect(itensDeAcao('esconder').map((i) => i.chave)).toContain('acao:ambiente')
  })

  it('"lateral" e "recolher" acham a acao de recolher a lateral (A32)', () => {
    expect(itensDeAcao('lateral').map((i) => i.tipo)).toEqual(['lateral'])
    expect(itensDeAcao('recolher').map((i) => i.tipo)).toEqual(['lateral'])
  })
})

describe('itensDeVista', () => {
  const vistas = [{ id: 'v1', nome: 'Revisão' }]

  it('sem texto: so "Vista: <nome>"', () => {
    expect(itensDeVista(vistas, '').map((i) => i.titulo)).toEqual(['Vista: Revisão'])
  })

  it('texto novo oferece guardar com esse nome; o nome de uma vista existente nao', () => {
    const pedidos = (consulta: string) => itensDeVista(vistas, consulta).map((i) => (i.tipo === 'vista' ? i.pedido : null))
    expect(pedidos('foco')).toContainEqual({ tipo: 'guardar', nome: 'foco' })
    expect(pedidos('revisão').some((p) => p?.tipo === 'guardar')).toBe(false)
  })

  it('"apagar" so quando a consulta casa', () => {
    expect(itensDeVista(vistas, 'apagar rev').map((i) => i.titulo)).toContain('Apagar vista: Revisão')
    expect(itensDeVista(vistas, '').some((i) => i.titulo.startsWith('Apagar'))).toBe(false)
  })
})

describe('agruparItens', () => {
  const quadro: ItemPaleta = { tipo: 'quadro', chave: 'q:1', titulo: 'a', detalhe: '', quadroId: '1' }
  const pasta: ItemPaleta = { tipo: 'pasta', chave: 'p:1', titulo: 'b', detalhe: '', repoId: '1' }
  const arquivo: ItemPaleta = { tipo: 'arquivo', chave: 'a:1', titulo: 'c', detalhe: '', repoId: '1', relativo: 'c' }
  const acao: ItemPaleta = { tipo: 'lateral', chave: 'acao:lateral', titulo: 'd', detalhe: '' }
  const mensagem: ItemPaleta = { tipo: 'mensagem', chave: 'm:x', titulo: 'e', detalhe: '', texto: 'x' }

  it('grupos na ordem do primeiro item de cada um, mantendo a ordem de dentro', () => {
    const grupos = agruparItens([quadro, arquivo, acao, pasta, mensagem])
    expect(grupos.map((g) => g.grupo)).toEqual(['Quadros', 'Arquivos', 'Comandos'])
    expect(grupos.map((g) => g.itens.map((i) => i.chave))).toEqual([['q:1', 'p:1'], ['a:1'], ['acao:lateral', 'm:x']])
  })

  it('o melhor resultado continua primeiro (o Enter vai nele)', () => {
    expect(agruparItens([acao, quadro, mensagem]).flatMap((g) => g.itens)[0]).toBe(acao)
    expect(agruparItens([quadro, acao])[0]?.grupo).toBe('Quadros')
  })

  it('grupo vazio nao aparece', () => {
    expect(agruparItens([arquivo]).map((g) => g.grupo)).toEqual(['Arquivos'])
    expect(agruparItens([])).toEqual([])
  })
})
