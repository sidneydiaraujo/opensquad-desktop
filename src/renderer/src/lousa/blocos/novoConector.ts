// O que o gesto de conector manda ao main (T39.4): conector com o padrao, sticky novo ligado e a checagem
// de linha repetida. Puro: os ids chegam prontos (quem sorteia e o hook).
import type { Bloco, Conector, Cor, DocumentoBlocos, Ponta } from '../../../../shared/blocos'
import type { Op } from '../../../../shared/blocos/ops'
import type { Posicao } from '../../../../shared/model'

export const TEXTO_JA_LIGADOS = 'Essas duas já estão ligadas.'

/** Tamanho do sticky que nasce quando a linha e solta no vazio. */
export const STICKY_SOLTO = { largura: 200, altura: 200 }

/** Conector novo com o padrao do gesto; se uma ponta e quadro, tracejado (desenho de "contexto"). */
export function conectorPadrao(id: string, de: Ponta, para: Ponta): Conector {
  const contexto = de.tipo === 'quadro' || para.tipo === 'quadro'
  return {
    id,
    de: { tipo: de.tipo, id: de.id },
    para: { tipo: para.tipo, id: para.id },
    cor: 'cinza',
    estilo: 'curvo',
    traco: contexto ? 'tracejado' : 'cheio',
    setas: 'fim',
    origem: { de: 'usuario' },
  }
}

/** Ja existe conector com as mesmas pontas na mesma direcao. */
export function jaLigados(conectores: readonly Conector[], de: Ponta, para: Ponta): boolean {
  return conectores.some((c) => c.de.tipo === de.tipo && c.de.id === de.id && c.para.tipo === para.tipo && c.para.id === para.id)
}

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
