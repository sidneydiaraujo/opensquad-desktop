// O que o gesto de conector manda ao main (T39.4): conector com o padrao, sticky novo ligado e a checagem
// de linha repetida. Puro: os ids chegam prontos (quem sorteia e o hook).
import type { Bloco, Cor, DocumentoBlocos, Ponta } from '../../../../shared/blocos'
import { conectorPadrao } from '../../../../shared/blocos/conector'
import type { Op } from '../../../../shared/blocos/ops'
import { semArrumacao } from '../esquema/juntos'
import type { Posicao } from '../../../../shared/model'

/** Tamanho do sticky que nasce quando a linha e solta no vazio. */
export const STICKY_SOLTO = { largura: 200, altura: 200 }

/** Cor do sticky novo: a do bloco de origem se ele for sticky; senao amarelo. */
export function corDoStickyNovo(doc: DocumentoBlocos, de: Ponta): Cor {
  const origem = de.tipo === 'bloco' ? doc.blocos.find((b) => b.id === de.id) : undefined
  return origem?.tipo === 'sticky' ? origem.cor : 'amarelo'
}

/**
 * Soltou no vazio: um sticky 200x200 centrado no ponto (da lousa), acima de todos, e o conector ate ele.
 * Vai num `enviar` so: um Ctrl+Z desfaz os dois.
 */
export function opsStickyLigado(doc: DocumentoBlocos, de: Ponta, ponto: Posicao, ids: { bloco: string; conector: string }): Op[] {
  const zAcima = doc.blocos.reduce((m, b) => Math.max(m, b.z), -1) + 1
  const { largura, altura } = STICKY_SOLTO
  const bloco: Bloco = {
    id: ids.bloco,
    tipo: 'sticky',
    texto: '',
    cor: corDoStickyNovo(doc, de),
    caixa: { x: Math.round(ponto.x - largura / 2), y: Math.round(ponto.y - altura / 2), largura, altura },
    z: zAcima,
    rev: 0,
    origem: { de: 'usuario' },
  }
  return [
    { op: 'criar', bloco },
    { op: 'ligar', conector: conectorPadrao(ids.conector, de, { tipo: 'bloco', id: ids.bloco }) },
  ]
}

export type Lado = 'cima' | 'baixo' | 'esquerda' | 'direita'

/** Vao entre o bloco e o clone que nasce ao lado (clique na bolinha, 0.4.20). */
export const VAO_CLONE = 60
const TENTATIVAS_CLONE = 10

type Caixa = Bloco['caixa']

function cruzam(a: Caixa, b: Caixa): boolean {
  return a.x < b.x + b.largura && b.x < a.x + a.largura && a.y < b.y + b.altura && b.y < a.y + a.altura
}

/** Lado da bolinha pelo id do handle (`conector-direita`); id estranho vale direita. */
export function ladoDoHandle(handleId: string | null | undefined): Lado {
  const lado = handleId?.replace('conector-', '')
  return lado === 'cima' || lado === 'baixo' || lado === 'esquerda' ? lado : 'direita'
}

/**
 * Onde o clone nasce: o mesmo tamanho, um bloco e um vao para o lado da bolinha. Se cair em cima de outro
 * bloco (frame nao conta: e moldura), anda mais um passo, ate 10 vezes.
 */
export function caixaDoClone(doc: DocumentoBlocos, origem: Bloco, lado: Lado): Caixa {
  const { largura, altura } = origem.caixa
  const passoX = lado === 'direita' ? largura + VAO_CLONE : lado === 'esquerda' ? -(largura + VAO_CLONE) : 0
  const passoY = lado === 'baixo' ? altura + VAO_CLONE : lado === 'cima' ? -(altura + VAO_CLONE) : 0
  const outros = doc.blocos.filter((b) => b.tipo !== 'frame' && b.id !== origem.id).map((b) => b.caixa)
  let caixa = { ...origem.caixa, x: origem.caixa.x + passoX, y: origem.caixa.y + passoY }
  for (let i = 1; i < TENTATIVAS_CLONE && outros.some((o) => cruzam(caixa, o)); i++) {
    caixa = { ...caixa, x: caixa.x + passoX, y: caixa.y + passoY }
  }
  return caixa
}

/**
 * Clique na bolinha: um bloco igual (tipo, cor, forma, fonte, tamanho), vazio para escrever, ao lado e ja
 * ligado. Frame nao clona (vazio). Vai num `enviar` so: um Ctrl+Z desfaz os dois.
 */
export function opsCloneLigado(doc: DocumentoBlocos, deId: string, lado: Lado, ids: { bloco: string; conector: string }): Op[] {
  const origem = doc.blocos.find((b) => b.id === deId)
  if (!origem || origem.tipo === 'frame') return []
  const zAcima = doc.blocos.reduce((m, b) => Math.max(m, b.z), -1) + 1
  const clone: Bloco = {
    ...semArrumacao(origem),
    id: ids.bloco,
    texto: '',
    caixa: caixaDoClone(doc, origem, lado),
    z: zAcima,
    rev: 0,
    origem: { de: 'usuario' },
  }
  const de: Ponta = { tipo: 'bloco', id: deId }
  return [
    // de um ramo recolhido, o clone nasceria escondido
    ...(origem.recolhido ? [{ op: 'atualizar' as const, id: origem.id, revBase: origem.rev, campos: { recolhido: false } }] : []),
    { op: 'criar', bloco: clone },
    { op: 'ligar', conector: conectorPadrao(ids.conector, de, { tipo: 'bloco', id: ids.bloco }) },
  ]
}
