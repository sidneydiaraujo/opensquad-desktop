// Alinhar, distribuir e igualar os blocos escolhidos (Fatia 52). Puro: devolve as caixas novas; vai tudo num `mover` so,
// um Ctrl+Z desfaz. Frame que anda leva o que esta inteiro dentro dele.
import type { Bloco, Caixa } from '../../../../shared/blocos'
import { dentroDoFrame } from './frames'

export type Arrumacao =
  | 'esquerda' | 'centro' | 'direita' | 'cima' | 'meio' | 'baixo'
  | 'distribuir-h' | 'distribuir-v' | 'mesma-largura' | 'mesma-altura'

export const ARRUMACOES: ReadonlyArray<{ id: Arrumacao; nome: string; minimo: number }> = [
  { id: 'esquerda', nome: 'Alinhar à esquerda', minimo: 2 },
  { id: 'centro', nome: 'Alinhar pelo centro', minimo: 2 },
  { id: 'direita', nome: 'Alinhar à direita', minimo: 2 },
  { id: 'distribuir-h', nome: 'Mesmo espaço entre eles, na horizontal', minimo: 3 },
  { id: 'mesma-largura', nome: 'Mesma largura', minimo: 2 },
  { id: 'cima', nome: 'Alinhar em cima', minimo: 2 },
  { id: 'meio', nome: 'Alinhar pelo meio', minimo: 2 },
  { id: 'baixo', nome: 'Alinhar embaixo', minimo: 2 },
  { id: 'distribuir-v', nome: 'Mesmo espaço entre eles, na vertical', minimo: 3 },
  { id: 'mesma-altura', nome: 'Mesma altura', minimo: 2 },
]

/** Um eixo da caixa: a mesma conta serve na horizontal e na vertical. */
type Eixo = 'h' | 'v'
const ini = (c: Caixa, e: Eixo): number => (e === 'h' ? c.x : c.y)
const tam = (c: Caixa, e: Eixo): number => (e === 'h' ? c.largura : c.altura)
const em = (c: Caixa, e: Eixo, v: number): Caixa => (e === 'h' ? { ...c, x: Math.round(v) } : { ...c, y: Math.round(v) })

/** O mesmo vao entre os blocos; o primeiro e o ultimo ficam. */
function distribuir(caixas: Caixa[], e: Eixo): Caixa[] {
  const ordem = caixas.map((c, i) => ({ c, i })).sort((a, b) => ini(a.c, e) + tam(a.c, e) / 2 - ini(b.c, e) - tam(b.c, e) / 2)
  const [primeiro, ultimo] = [ordem[0]!.c, ordem.at(-1)!.c]
  const total = ini(ultimo, e) + tam(ultimo, e) - ini(primeiro, e)
  const vao = (total - caixas.reduce((s, c) => s + tam(c, e), 0)) / (caixas.length - 1)
  const saida = [...caixas]
  let lugar = ini(primeiro, e)
  for (const { c, i } of ordem) {
    saida[i] = em(c, e, lugar)
    lugar += tam(c, e) + vao
  }
  return saida
}

function novas(caixas: Caixa[], como: Arrumacao): Caixa[] {
  if (como === 'distribuir-h') return distribuir(caixas, 'h')
  if (como === 'distribuir-v') return distribuir(caixas, 'v')
  if (como === 'mesma-largura') return caixas.map((c) => ({ ...c, largura: Math.max(...caixas.map((x) => x.largura)) }))
  if (como === 'mesma-altura') return caixas.map((c) => ({ ...c, altura: Math.max(...caixas.map((x) => x.altura)) }))
  const e: Eixo = como === 'esquerda' || como === 'centro' || como === 'direita' ? 'h' : 'v'
  const de = Math.min(...caixas.map((c) => ini(c, e)))
  const ate = Math.max(...caixas.map((c) => ini(c, e) + tam(c, e)))
  if (como === 'esquerda' || como === 'cima') return caixas.map((c) => em(c, e, de))
  if (como === 'direita' || como === 'baixo') return caixas.map((c) => em(c, e, ate - tam(c, e)))
  return caixas.map((c) => em(c, e, (de + ate - tam(c, e)) / 2))
}

/** As caixas que mudam ao arrumar os `ids`. Bloco dentro de um frame tambem escolhido anda com o frame, nao sozinho. */
export function arrumar(ids: ReadonlySet<string>, blocos: Bloco[], como: Arrumacao): Array<{ id: string; caixa: Caixa }> {
  const filhosDe = new Map(blocos.filter((b) => b.tipo === 'frame' && ids.has(b.id)).map((f) => [f.id, dentroDoFrame(f, blocos)]))
  const levados = new Set([...filhosDe.values()].flat())
  const alvo = blocos.filter((b) => ids.has(b.id) && !levados.has(b.id))
  const minimo = ARRUMACOES.find((a) => a.id === como)!.minimo
  if (alvo.length < minimo) return []
  const depois = novas(alvo.map((b) => b.caixa), como)
  const porId = new Map(blocos.map((b) => [b.id, b]))
  const saida = new Map<string, Caixa>()
  alvo.forEach((b, i) => {
    const [a, d] = [b.caixa, depois[i]!]
    if (a.x === d.x && a.y === d.y && a.largura === d.largura && a.altura === d.altura) return
    saida.set(b.id, d)
    const [dx, dy] = [d.x - a.x, d.y - a.y]
    if (dx === 0 && dy === 0) return
    for (const f of filhosDe.get(b.id) ?? []) {
      const c = porId.get(f)!.caixa
      saida.set(f, { ...c, x: c.x + dx, y: c.y + dy })
    }
  })
  return [...saida].map(([id, caixa]) => ({ id, caixa }))
}
