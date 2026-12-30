// Blocos do documento viram nos do React Flow (T37.4). Puro: sem React, sem window.
import type { Node } from '@xyflow/react'
import type { Bloco, DocumentoBlocos } from '../../../../shared/blocos'
import { aplicarOps, type Op } from '../../../../shared/blocos/ops'
import { filhosDeCada, guardadosPor } from '../../../../shared/blocos/ramos'
import type { Ramo } from '../esquema/EnfeitesBloco'
import type { ComoRecolher } from '../esquema/recolher'
import { ordemDosFrames } from './frames'
import type { Lado } from './novoConector'

export interface AcoesBloco {
  /** Texto novo (ou titulo do frame); a tela manda `atualizar` com o `rev` que ela conhece. */
  salvarTexto(blocoId: string, texto: string): void
  /** Clique numa bolinha (0.4.20): um bloco igual nasce desse lado, vazio e ja ligado. */
  clonar(blocoId: string, lado: Lado): void
  // Fatia 53: o que o campo e o bloco pedem ao esquema
  /** Tab no campo: o proximo bloco, ja ligado. */
  filho(blocoId: string): void
  /** Enter num bloco nascido do teclado: um irmao. */
  irmao(blocoId: string): void
  /** Esc num bloco nascido do teclado e ainda vazio: ele sai e o pai volta a ser o escolhido. */
  desistir(blocoId: string): void
  negritar(blocoId: string): void
  recolher(blocoId: string, como: ComoRecolher): void
  /** Dois cliques num bloco agrupado. */
  abrirGrupo(blocoId: string): void
}

export interface DadoBloco extends Record<string, unknown> {
  bloco: Bloco
  acoes: AcoesBloco
  /** Sobe quando o texto foi trocado por outra mao (rev-velha): o campo de texto recomeca do valor novo. */
  recarga: number
  /** So quem tem algum bloco ligado depois dele. */
  ramo?: Ramo
}

export type BlocoNo = Node<DadoBloco, 'bloco'>

/** Blocos ficam de -2000 a -1001: abaixo dos quadros (0) mesmo com a elevacao de +1000 da selecao. */
const Z_BASE = -2000
const Z_MAXIMO = 999

/**
 * Um no por bloco, na ordem de `z` (empate: ordem do documento). `anteriores` devolve o no que ja
 * estava na tela quando o bloco e o mesmo objeto: o React Flow pula o que nao mudou.
 */
export function montarNosDeBlocos(
  doc: DocumentoBlocos,
  acoes: AcoesBloco,
  recargas: ReadonlyMap<string, number> = new Map(),
  anteriores: ReadonlyMap<string, BlocoNo> = new Map(),
): BlocoNo[] {
  const zFrames = ordemDosFrames(doc.blocos)
  const filhos = filhosDeCada(doc.conectores)
  const guardados = guardadosPor(doc)
  const fora = new Set([...guardados.values()].flat())
  const ordenados = doc.blocos.map((b, i) => ({ b, i })).sort((x, y) => x.b.z - y.b.z || x.i - y.i)
  return ordenados.map(({ b }, rank): BlocoNo => {
    const recarga = recargas.get(b.id) ?? 0
    const zIndex = zFrames.get(b.id) ?? Z_BASE + Math.min(rank, Z_MAXIMO)
    const hidden = fora.has(b.id)
    const quantos = b.tipo === 'frame' ? 0 : (filhos.get(b.id)?.filter((f) => !fora.has(f)).length ?? 0)
    const ramo: Ramo | undefined = quantos > 0 || guardados.has(b.id) ? { filhos: quantos, guardados: guardados.get(b.id)?.length ?? 0 } : undefined
    const antigo = anteriores.get(b.id)
    const mesmo = antigo && antigo.data.bloco === b && antigo.data.acoes === acoes && antigo.data.recarga === recarga && antigo.zIndex === zIndex
    if (mesmo && !!antigo.hidden === hidden && antigo.data.ramo?.filhos === ramo?.filhos && antigo.data.ramo?.guardados === ramo?.guardados) {
      return antigo
    }
    return {
      id: b.id,
      type: 'bloco',
      position: { x: b.caixa.x, y: b.caixa.y },
      style: { width: b.caixa.largura, height: b.caixa.altura },
      zIndex,
      // o CSS do frame deixa o miolo vazio sem clique (sem :has()); ver FrameNode
      ...(b.tipo === 'frame' || b.travado ? { className: [b.tipo === 'frame' && 'bloco-no-frame', b.travado && 'bloco-travado'].filter(Boolean).join(' ') } : {}),
      // travado: nem o mouse nem o laco pegam; o clique para destravar e do useGrupos
      ...(b.travado ? { draggable: false, selectable: false } : {}),
      ...(hidden ? { hidden } : {}),
      data: { bloco: b, acoes, recarga, ...(ramo ? { ramo } : {}) },
    }
  })
}

/**
 * O no novo (do documento) sobre o que ja esta na tela. Posicao e tamanho que o usuario acabou de ajustar valem
 * ate o eco chegar; mas se a caixa do documento mudou (outra mao moveu, ou desfazer), o documento manda.
 * A selecao fica sempre.
 */
export function mesclarComTela(novo: BlocoNo, antigo: BlocoNo): BlocoNo {
  const a = antigo.data.bloco.caixa
  const b = novo.data.bloco.caixa
  const mesmaPosicao = a.x === b.x && a.y === b.y
  const mesmoTamanho = a.largura === b.largura && a.altura === b.altura
  return {
    ...novo,
    // guardado num ramo, deixa de estar escolhido: o Delete nao pode levar o que nao se ve
    selected: antigo.selected && !novo.hidden,
    position: mesmaPosicao ? antigo.position : novo.position,
    ...(mesmoTamanho ? { width: antigo.width, height: antigo.height, style: antigo.style } : {}),
  }
}

/** Aplica no documento da tela o que o main aceitou (as recusas nao importam: ele ja decidiu). */
export function mesclarOps(doc: DocumentoBlocos, ops: Op[]): DocumentoBlocos {
  return aplicarOps(doc, ops).doc
}
