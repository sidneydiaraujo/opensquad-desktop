// O desenho inteiro de uma seta (Fatia 49): de onde sai, por onde passa e onde chega. Puro: o ConectorEdge so pinta.
// Sem dobra, os caminhos sao os do React Flow, como antes; com dobra, a linha passa pelo ponto que o usuario puxou.
import { getBezierPath, getSmoothStepPath, getStraightPath, Position } from '@xyflow/react'
import type { Conector, Dobra, Lado, TipoForma } from '../../../../shared/blocos'
import { pontoNaBorda } from './contorno'
import { ladoMaisPerto, type Retangulo } from './pontas'

export interface Ponto {
  x: number
  y: number
}

/** Uma ponta como a tela a ve agora: a caixa onde encosta (0x0 se solta) e o lugar preso, se houver. */
export interface PontaNaTela {
  caixa: Retangulo
  lado?: Lado
  em?: number
  forma?: TipoForma
  livre?: boolean
}

export interface Tracado {
  d: string
  s: Ponto
  t: Ponto
  /** Onde ficam o rotulo e a alca de curvar. */
  meio: Ponto
}

const POSICAO: Record<Lado, Position> = { cima: Position.Top, baixo: Position.Bottom, esquerda: Position.Left, direita: Position.Right }
const RAIO = 8
const n = (v: number): number => Math.round(v * 100) / 100
const deitado = (l: Lado): boolean => l === 'esquerda' || l === 'direita'
const centro = (p: PontaNaTela): Ponto => ({ x: p.caixa.cx, y: p.caixa.cy })
const noPonto = (p: Ponto): Retangulo => ({ cx: p.x, cy: p.y, largura: 0, altura: 0 })

/** O ponto da dobra na lousa. A base e o centro das duas pontas: nao muda quando a seta troca de lado. */
export function pontoDaDobra(a: Ponto, b: Ponto, dobra: Dobra): Ponto {
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const compr = Math.hypot(dx, dy) || 1
  return { x: a.x + dx * dobra.ao - (dy / compr) * dobra.fora, y: a.y + dy * dobra.ao + (dx / compr) * dobra.fora }
}

/** A dobra que faz a linha passar em `p`; quase na linha reta (menos de `imã` px) = nenhuma. */
export function dobraDoPonto(a: Ponto, b: Ponto, p: Ponto, ima = 0): Dobra | null {
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const compr = Math.hypot(dx, dy)
  if (compr < 1) return null
  const [px, py] = [p.x - a.x, p.y - a.y]
  const fora = (px * -dy + py * dx) / compr
  const ao = (px * dx + py * dy) / (compr * compr)
  if (Math.abs(fora) < ima && ao > 0 && ao < 1) return null
  return { ao: Math.min(20, Math.max(-20, Math.round(ao * 1000) / 1000)), fora: Math.round(fora) }
}

/** Linha de cantos retos, arredondados sem passar da metade de cada trecho. */
export function cantosArredondados(pontos: Ponto[], raio = RAIO): string {
  const p = pontos.filter((q, i) => i === 0 || Math.hypot(q.x - pontos[i - 1]!.x, q.y - pontos[i - 1]!.y) > 0.5)
  let d = `M ${n(p[0]!.x)} ${n(p[0]!.y)}`
  for (let i = 1; i < p.length; i++) {
    const [antes, aqui, depois] = [p[i - 1]!, p[i]!, p[i + 1]]
    if (!depois) {
      d += ` L ${n(aqui.x)} ${n(aqui.y)}`
      break
    }
    const [ca, cd] = [Math.hypot(aqui.x - antes.x, aqui.y - antes.y), Math.hypot(depois.x - aqui.x, depois.y - aqui.y)]
    const r = Math.min(raio, ca / 2, cd / 2)
    const ate = (q: Ponto, c: number): string => `${n(aqui.x + ((q.x - aqui.x) * r) / c)} ${n(aqui.y + ((q.y - aqui.y) * r) / c)}`
    d += ` L ${ate(antes, ca)} Q ${n(aqui.x)} ${n(aqui.y)} ${ate(depois, cd)}`
  }
  return d
}

/** O lado de onde o cotovelo dobrado sai: segue o eixo mais comprido da seta, virado para o ponto puxado. */
function ladoDoCotovelo(p: PontaNaTela, m: Ponto, horizontal: boolean): Lado {
  if (p.lado) return p.lado
  if (horizontal) return m.x >= p.caixa.cx ? 'direita' : 'esquerda'
  return m.y >= p.caixa.cy ? 'baixo' : 'cima'
}

/** Cotovelo puxado: o trecho do meio passa pelo ponto. */
function cotoveloPor(s: Ponto, sl: Lado, t: Ponto, tl: Lado, m: Ponto): { d: string; meio: Ponto } {
  if (deitado(sl) && deitado(tl)) return { d: cantosArredondados([s, { x: m.x, y: s.y }, { x: m.x, y: t.y }, t]), meio: { x: m.x, y: (s.y + t.y) / 2 } }
  if (!deitado(sl) && !deitado(tl)) return { d: cantosArredondados([s, { x: s.x, y: m.y }, { x: t.x, y: m.y }, t]), meio: { x: (s.x + t.x) / 2, y: m.y } }
  // um lado deitado e outro em pe: da a volta pelo ponto
  const pontos = deitado(sl) ? [s, { x: m.x, y: s.y }, m, { x: t.x, y: m.y }, t] : [s, { x: s.x, y: m.y }, m, { x: m.x, y: t.y }, t]
  return { d: cantosArredondados(pontos), meio: m }
}

function semDobra(estilo: Conector['estilo'], s: Ponto, sl: Lado, t: Ponto, tl: Lado): { d: string; meio: Ponto } {
  const base = { sourceX: s.x, sourceY: s.y, targetX: t.x, targetY: t.y }
  const comLados = { ...base, sourcePosition: POSICAO[sl], targetPosition: POSICAO[tl] }
  const [d, x, y] = estilo === 'reto' ? getStraightPath(base) : estilo === 'curvo' ? getBezierPath(comLados) : getSmoothStepPath(comLados)
  return { d, meio: { x, y } }
}

/** A seta inteira. */
export function tracar(c: Pick<Conector, 'estilo' | 'dobra'>, de: PontaNaTela, para: PontaNaTela): Tracado {
  const [a, b] = [centro(de), centro(para)]
  const m = c.dobra ? pontoDaDobra(a, b, c.dobra) : null
  const horizontal = de.lado || para.lado ? deitado((de.lado ?? para.lado) as Lado) : Math.abs(b.x - a.x) >= Math.abs(b.y - a.y)
  const lado = (p: PontaNaTela, outra: PontaNaTela): Lado => {
    if (m && c.estilo === 'cotovelo') return ladoDoCotovelo(p, m, horizontal)
    return p.lado ?? ladoMaisPerto(p.caixa, m ? noPonto(m) : outra.caixa)
  }
  const [sl, tl] = [lado(de, para), lado(para, de)]
  const encosta = (p: PontaNaTela, l: Lado): Ponto => (p.livre ? centro(p) : pontoNaBorda(p.caixa, l, p.lado ? (p.em ?? 0.5) : 0.5, p.forma))
  const [s, t] = [encosta(de, sl), encosta(para, tl)]
  if (!m) return { ...semDobra(c.estilo, s, sl, t, tl), s, t }
  if (c.estilo === 'cotovelo') return { ...cotoveloPor(s, sl, t, tl, m), s, t }
  if (c.estilo === 'reto') return { d: `M ${n(s.x)} ${n(s.y)} L ${n(m.x)} ${n(m.y)} L ${n(t.x)} ${n(t.y)}`, meio: m, s, t }
  // a curva que passa em `m` na metade do caminho
  const k = { x: 2 * m.x - (s.x + t.x) / 2, y: 2 * m.y - (s.y + t.y) / 2 }
  return { d: `M ${n(s.x)} ${n(s.y)} Q ${n(k.x)} ${n(k.y)} ${n(t.x)} ${n(t.y)}`, meio: m, s, t }
}
