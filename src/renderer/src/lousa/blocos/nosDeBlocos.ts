// Blocos do documento viram nos do React Flow (T37.4). Puro: sem React, sem window.
import type { Node } from '@xyflow/react'
import type { Bloco, DocumentoBlocos } from '../../../../shared/blocos'
import { aplicarOps, type Op } from '../../../../shared/blocos/ops'
import { ordemDosFrames } from './frames'
import type { Lado } from './novoConector'

export interface AcoesBloco {
  /** Texto novo (ou titulo do frame); a tela manda `atualizar` com o `rev` que ela conhece. */
  salvarTexto(blocoId: string, texto: string): void
  /** Clique numa bolinha (0.4.20): um bloco igual nasce desse lado, vazio e ja ligado. */
  clonar(blocoId: string, lado: Lado): void
}

export interface DadoBloco extends Record<string, unknown> {
  bloco: Bloco
  acoes: AcoesBloco
  /** Sobe quando o texto foi trocado por outra mao (rev-velha): o campo de texto recomeca do valor novo. */
  recarga: number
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
  const ordenados = doc.blocos.map((b, i) => ({ b, i })).sort((x, y) => x.b.z - y.b.z || x.i - y.i)
  return ordenados.map(({ b }, rank): BlocoNo => {
    const recarga = recargas.get(b.id) ?? 0
    const zIndex = zFrames.get(b.id) ?? Z_BASE + Math.min(rank, Z_MAXIMO)
    const antigo = anteriores.get(b.id)
    if (antigo && antigo.data.bloco === b && antigo.data.acoes === acoes && antigo.data.recarga === recarga && antigo.zIndex === zIndex) {
      return antigo
    }
    return {
      id: b.id,
      type: 'bloco',
      position: { x: b.caixa.x, y: b.caixa.y },
      style: { width: b.caixa.largura, height: b.caixa.altura },
      zIndex,
      // o CSS do frame deixa o miolo vazio sem clique (sem :has()); ver FrameNode
      ...(b.tipo === 'frame' ? { className: 'bloco-no-frame' } : {}),
      data: { bloco: b, acoes, recarga },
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
    selected: antigo.selected,
    position: mesmaPosicao ? antigo.position : novo.position,
    ...(mesmoTamanho ? { width: antigo.width, height: antigo.height, style: antigo.style } : {}),
  }
}

/** Aplica no documento da tela o que o main aceitou (as recusas nao importam: ele ja decidiu). */
export function mesclarOps(doc: DocumentoBlocos, ops: Op[]): DocumentoBlocos {
  return aplicarOps(doc, ops).doc
}
