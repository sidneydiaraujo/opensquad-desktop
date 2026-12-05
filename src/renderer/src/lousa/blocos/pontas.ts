// Geometria das pontas dos conectores (T39.2): de que lado de cada caixa a linha sai e onde. Puro, sem React:
// a aresta flutuante so pede os numeros. A ponta segue o outro bloco, entao o lado muda quando ele se move.
import { Position } from '@xyflow/react'
import type { Lado } from '../../../../shared/blocos'

/** Centro e tamanho de uma caixa, no espaco da lousa. */
export interface Retangulo {
  cx: number
  cy: number
  largura: number
  altura: number
}

const POSICAO: Record<Lado, Position> = {
  cima: Position.Top,
  baixo: Position.Bottom,
  esquerda: Position.Left,
  direita: Position.Right,
}

/** Meia medida que nunca e zero: caixa de largura 0 nao divide por zero. */
const meia = (medida: number): number => Math.max(Math.abs(medida) / 2, 1e-6)

/**
 * Lado do retangulo `de` virado para o centro de `para` (pelo angulo, ponderado pela proporcao da caixa).
 * Empate (diagonal exata, centros iguais) vai para o lado horizontal: decide sempre igual, sem pisca-pisca.
 */
export function ladoMaisPerto(de: Retangulo, para: Retangulo): Lado {
  const dx = para.cx - de.cx
  const dy = para.cy - de.cy
  // em "meias caixas": numa caixa larga e baixa, subir um pouco ja conta mais que andar de lado
  const nx = Math.abs(dx) / meia(de.largura)
  const ny = Math.abs(dy) / meia(de.altura)
  if (nx >= ny) return dx >= 0 ? 'direita' : 'esquerda'
  return dy > 0 ? 'baixo' : 'cima'
}

/** Meio do lado dado, a `folga` px para fora da borda (folga padrao 2: a ponta da seta nao some sob o bloco). */
export function pontoNoLado(r: Retangulo, lado: Lado, folga = 2): { x: number; y: number } {
  const mx = Math.abs(r.largura) / 2 + folga
  const my = Math.abs(r.altura) / 2 + folga
  if (lado === 'cima') return { x: r.cx, y: r.cy - my }
  if (lado === 'baixo') return { x: r.cx, y: r.cy + my }
  if (lado === 'esquerda') return { x: r.cx - mx, y: r.cy }
  return { x: r.cx + mx, y: r.cy }
}

/** As duas pontas da aresta flutuante: ponto e Position de cada lado (Position e o que os path helpers pedem). */
export function pontasFlutuantes(
  de: Retangulo,
  para: Retangulo,
): { sx: number; sy: number; sPos: Position; tx: number; ty: number; tPos: Position } {
  const ladoDe = ladoMaisPerto(de, para)
  const ladoPara = ladoMaisPerto(para, de)
  const s = pontoNoLado(de, ladoDe)
  const t = pontoNoLado(para, ladoPara)
  return { sx: s.x, sy: s.y, sPos: POSICAO[ladoDe], tx: t.x, ty: t.y, tPos: POSICAO[ladoPara] }
}
