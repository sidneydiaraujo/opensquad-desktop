// Tudo o que o usuario pode tirar da tela (Fatia 54), nos grupos em que aparece. O mapa nao entra: ele fica sempre, e e
// por ele que se volta. Puro.
import type { NomeIcone } from '../componentes/icones'
import type { Gaveta } from '../lateral/gaveta'
import type { IdFerramenta } from '../lousa/barra/ferramentas'

export type IdElemento =
  | 'marca' | 'contadores' | 'uso' | 'busca' | 'avisos' | 'atualizacao' | 'engrenagem'
  | `gaveta-${Gaveta}`
  | `zoom-${'menos' | 'valor' | 'mais' | 'ajustar'}`
  | IdFerramenta

export interface Elemento {
  id: IdElemento
  nome: string
  icone: NomeIcone
  /** O que muda alem de o botao sumir. */
  nota?: string
}

export interface GrupoDeElementos {
  titulo: string
  elementos: readonly Elemento[]
}

export const GRUPOS_DO_AMBIENTE: readonly GrupoDeElementos[] = [
  {
    titulo: 'Barra de cima',
    elementos: [
      { id: 'marca', nome: 'Marca Mãozinha', icone: 'mao' },
      { id: 'contadores', nome: 'Quem está trabalhando', icone: 'gira' },
      { id: 'uso', nome: 'Uso das contas', icone: 'pessoas' },
      { id: 'busca', nome: 'Buscar ou comandar', icone: 'busca', nota: 'Ctrl+K continua abrindo' },
      { id: 'avisos', nome: 'Avisos', icone: 'caixa', nota: 'Os cartões que aparecem sozinhos também saem' },
      { id: 'atualizacao', nome: 'Versão nova', icone: 'baixa', nota: 'Só aparece quando há uma pronta' },
      { id: 'engrenagem', nome: 'Configurações', icone: 'ajustes', nota: 'Escondida, ela passa para o mapa' },
    ],
  },
  {
    titulo: 'Gavetas',
    elementos: [
      { id: 'gaveta-quadros', nome: 'Quadros e pastas', icone: 'grade' },
      { id: 'gaveta-historico', nome: 'Histórico', icone: 'hist' },
      { id: 'gaveta-arquivos', nome: 'Arquivos', icone: 'arquivo' },
    ],
  },
  {
    titulo: 'Quadros e mouse',
    elementos: [
      { id: 'novo-quadro', nome: 'Novo quadro', icone: 'quadro-novo', nota: 'Dois cliques na lousa continuam criando' },
      { id: 'selecionar', nome: 'Selecionar', icone: 'seta' },
      { id: 'mover', nome: 'Mão', icone: 'mao' },
    ],
  },
  {
    titulo: 'Planejamento',
    elementos: [
      { id: 'sticky', nome: 'Sticky', icone: 'nota' },
      { id: 'texto', nome: 'Texto', icone: 'texto' },
      { id: 'forma', nome: 'Forma', icone: 'formas' },
      { id: 'seta', nome: 'Seta', icone: 'seta-solta' },
      { id: 'frame', nome: 'Frame', icone: 'frame' },
      { id: 'templates', nome: 'Templates', icone: 'tpl' },
      { id: 'lista', nome: 'Lista vira blocos', icone: 'lista' },
      { id: 'desfazer', nome: 'Desfazer', icone: 'desfaz' },
      { id: 'refazer', nome: 'Refazer', icone: 'refaz' },
      { id: 'procurar', nome: 'Procurar na lousa', icone: 'busca' },
      { id: 'atalhos', nome: 'Atalhos', icone: 'teclado' },
    ],
  },
  {
    titulo: 'Zoom',
    elementos: [
      { id: 'zoom-menos', nome: 'Diminuir', icone: 'menos' },
      { id: 'zoom-valor', nome: 'Porcentagem', icone: 'busca' },
      { id: 'zoom-mais', nome: 'Aumentar', icone: 'mais' },
      { id: 'zoom-ajustar', nome: 'Encaixar tudo', icone: 'ajustar' },
    ],
  },
]

export const TODOS_OS_ELEMENTOS: readonly IdElemento[] = GRUPOS_DO_AMBIENTE.flatMap((g) => g.elementos.map((e) => e.id))
