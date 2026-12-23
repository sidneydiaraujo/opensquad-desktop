// Guias ao arrastar (Fatia 52): chegando perto do alinhamento com outro bloco, o arraste gruda e uma linha mostra com
// quem alinhou. Puro, menos o quadro de avisos no fim (quem desenha e o LinhasGuia.tsx).
import type { Caixa } from '../../../../shared/blocos'

/** Linha na lousa: vertical em x, de y a y (ou horizontal). */
export interface Guia {
  eixo: 'v' | 'h'
  em: number
  de: number
  ate: number
}

/** Perto quanto (px de tela) para grudar. */
export const PERTO = 6

const tres = (inicio: number, tamanho: number): number[] => [inicio, inicio + tamanho / 2, inicio + tamanho]

/** Menor passo que alinha um dos tres pontos (comeco, meio, fim) com os de outra caixa; null = ninguem perto. */
function passo(meus: number[], outros: number[][], folga: number): number | null {
  let melhor: number | null = null
  for (const o of outros)
    for (const a of o)
      for (const m of meus) {
        const d = a - m
        if (Math.abs(d) <= folga && (melhor === null || Math.abs(d) < Math.abs(melhor))) melhor = d
      }
  return melhor
}

/** Quanto deslocar a caixa arrastada para ela alinhar, e as guias que explicam. */
export function alinharComOutros(minha: Caixa, outras: readonly Caixa[], folga: number): { dx: number; dy: number; guias: Guia[] } {
  const dx = passo(tres(minha.x, minha.largura), outras.map((o) => tres(o.x, o.largura)), folga)
  const dy = passo(tres(minha.y, minha.altura), outras.map((o) => tres(o.y, o.altura)), folga)
  const c = { ...minha, x: minha.x + (dx ?? 0), y: minha.y + (dy ?? 0) }
  const guias = new Map<string, Guia>()
  const juntar = (eixo: Guia['eixo'], em: number, de: number, ate: number): void => {
    const chave = `${eixo}${Math.round(em * 10)}`
    const g = guias.get(chave)
    guias.set(chave, { eixo, em, de: Math.min(de, g?.de ?? de), ate: Math.max(ate, g?.ate ?? ate) })
  }
  const igual = (a: number, b: number): boolean => Math.abs(a - b) < 0.01
  for (const o of outras) {
    if (dx !== null)
      for (const x of tres(c.x, c.largura)) if (tres(o.x, o.largura).some((v) => igual(v, x))) juntar('v', x, Math.min(c.y, o.y), Math.max(c.y + c.altura, o.y + o.altura))
    if (dy !== null)
      for (const y of tres(c.y, c.altura)) if (tres(o.y, o.altura).some((v) => igual(v, y))) juntar('h', y, Math.min(c.x, o.x), Math.max(c.x + c.largura, o.x + o.largura))
  }
  return { dx: dx ?? 0, dy: dy ?? 0, guias: [...guias.values()] }
}

/** A caixa que cobre todas. */
export function caixaDeTodas(caixas: readonly Caixa[]): Caixa {
  const x = Math.min(...caixas.map((c) => c.x))
  const y = Math.min(...caixas.map((c) => c.y))
  return { x, y, largura: Math.max(...caixas.map((c) => c.x + c.largura)) - x, altura: Math.max(...caixas.map((c) => c.y + c.altura)) - y }
}

let atuais: readonly Guia[] = []
const ouvintes = new Set<() => void>()
export const guiasAtuais = (): readonly Guia[] => atuais
export function mostrarGuias(g: readonly Guia[]): void {
  if (g.length === 0 && atuais.length === 0) return
  atuais = g
  ouvintes.forEach((f) => f())
}
export const assinarGuias = (f: () => void): (() => void) => {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}
