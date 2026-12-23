// Desenho das formas (T38.1; Fatia 52): caminho SVG e area util do texto. Puro, sem React: o BlocoForma so desenha.
// Coordenadas no viewBox 0 0 l a; `e` e a folga para o traco nao ser cortado na borda da caixa.
import type { TipoForma } from '../../../../shared/blocos'
import { AREA_NOVA, cantosDaForma, NUVEM, type P } from './formasNovas'

export interface Area {
  x: number
  y: number
  largura: number
  altura: number
}

/** Duas casas bastam no SVG e deixam o caminho legivel no teste. */
const n = (v: number): string => String(Math.round(v * 100) / 100)

const ponto = (x: number, y: number): string => `${n(x)} ${n(y)}`

function poligono(pontos: ReadonlyArray<P>): string {
  return pontos.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${ponto(x, y)}`).join(' ') + ' Z'
}

/** Medidas que o caminho e a area do texto dividem (para os dois nunca discordarem). */
function medidas(l: number, a: number, e: number) {
  const folga = Math.max(0, Math.min(e, l / 4, a / 4))
  const w = l - 2 * folga
  const h = a - 2 * folga
  return {
    folga,
    w,
    h,
    raio: Math.min(12, w / 4, h / 4), // canto do arredondado
    tampa: Math.min(h * 0.12, w / 4), // meia altura da elipse da tampa do cilindro
    ponta: Math.min(w * 0.2, h * 0.58), // quanto o hexagono entra de cada lado
    incl: w * 0.2, // inclinacao do paralelogramo
  }
}

/** Caminho SVG da forma numa caixa de largura l e altura a (viewBox 0 0 l a), com folga e para o traço. */
export function caminhoForma(forma: TipoForma, l: number, a: number, e = 1): string {
  const m = medidas(l, a, e)
  const x0 = m.folga
  const y0 = m.folga
  const x1 = l - m.folga
  const y1 = a - m.folga
  const cx = l / 2
  const cy = a / 2
  switch (forma) {
    case 'retangulo':
      return poligono([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])
    case 'arredondado': {
      const r = m.raio
      return (
        `M ${ponto(x0 + r, y0)} H ${n(x1 - r)} A ${n(r)} ${n(r)} 0 0 1 ${ponto(x1, y0 + r)} V ${n(y1 - r)} ` +
        `A ${n(r)} ${n(r)} 0 0 1 ${ponto(x1 - r, y1)} H ${n(x0 + r)} A ${n(r)} ${n(r)} 0 0 1 ${ponto(x0, y1 - r)} ` +
        `V ${n(y0 + r)} A ${n(r)} ${n(r)} 0 0 1 ${ponto(x0 + r, y0)} Z`
      )
    }
    case 'elipse': {
      const rx = m.w / 2
      const ry = m.h / 2
      return `M ${ponto(x0, cy)} A ${n(rx)} ${n(ry)} 0 1 1 ${ponto(x1, cy)} A ${n(rx)} ${n(ry)} 0 1 1 ${ponto(x0, cy)} Z`
    }
    case 'cilindro': {
      const rx = m.w / 2
      const ry = m.tampa
      const topo = y0 + ry
      const fundo = y1 - ry
      // corpo fechado e, por cima, a metade da frente da tampa (a linha que faz parecer um cilindro)
      return (
        `M ${ponto(x0, topo)} A ${n(rx)} ${n(ry)} 0 0 1 ${ponto(x1, topo)} V ${n(fundo)} ` +
        `A ${n(rx)} ${n(ry)} 0 0 1 ${ponto(x0, fundo)} Z M ${ponto(x0, topo)} A ${n(rx)} ${n(ry)} 0 0 0 ${ponto(x1, topo)}`
      )
    }
    case 'documento': {
      // a barra de baixo ondula: desce a esquerda, sobe a direita
      const [base, onda] = [y0 + m.h * 0.88, m.h * 0.24]
      return `M ${ponto(x0, y0)} H ${n(x1)} V ${n(base)} Q ${ponto(x0 + m.w * 0.75, base - onda)} ${ponto(cx, base)} T ${ponto(x0, base)} Z`
    }
    case 'balao': {
      const r = m.raio
      const base = y0 + m.h * 0.8
      return (
        `M ${ponto(x0 + r, y0)} H ${n(x1 - r)} Q ${ponto(x1, y0)} ${ponto(x1, y0 + r)} V ${n(base - r)} Q ${ponto(x1, base)} ${ponto(x1 - r, base)} ` +
        `H ${n(x0 + m.w * 0.42)} L ${ponto(x0 + m.w * 0.22, y1)} V ${n(base)} H ${n(x0 + r)} Q ${ponto(x0, base)} ${ponto(x0, base - r)} V ${n(y0 + r)} Q ${ponto(x0, y0)} ${ponto(x0 + r, y0)} Z`
      )
    }
    case 'nuvem': {
      const p = NUVEM.map(([x, y]) => [x0 + x * m.w, y0 + y * m.h] as const)
      const gomos = NUVEM.slice(1).map(([x, y], i) => {
        const raio = 0.6 * Math.hypot(x - NUVEM[i]![0], y - NUVEM[i]![1])
        return `A ${n(raio * m.w)} ${n(raio * m.h)} 0 0 1 ${ponto(p[i + 1]![0], p[i + 1]![1])}`
      })
      return `M ${ponto(p[0]![0], p[0]![1])} ${gomos.join(' ')} Z`
    }
    default:
      return poligono((cantosDaForma(forma, m.w, m.h) ?? []).map(([x, y]) => [x0 + x, y0 + y] as const))
  }
}

/** Retângulo útil para o texto dentro da forma (losango e elipse têm menos área). */
export function areaTexto(forma: TipoForma, l: number, a: number): Area {
  const m = medidas(l, a, 1)
  const pad = Math.min(8, l / 10, a / 10)
  let { w, h } = m
  let dy = 0
  switch (forma) {
    case 'elipse':
      w *= Math.SQRT1_2 // maior retangulo dentro da elipse
      h *= Math.SQRT1_2
      break
    case 'losango':
      w /= 2
      h /= 2
      break
    case 'cilindro':
      dy = m.tampa / 2 // a tampa ocupa 2 * tampa em cima; o fundo, 1 * tampa
      h -= 3 * m.tampa
      break
    case 'hexagono':
      w -= 2 * m.ponta
      break
    case 'paralelogramo':
      w -= m.incl
      break
    case 'arredondado':
      w -= m.raio * 0.6
      h -= m.raio * 0.6
      break
    case 'retangulo':
      break
    default: {
      const nova = AREA_NOVA[forma]
      if (!nova) break
      dy = h * nova.dy
      w *= nova.w
      h *= nova.h
    }
  }
  const largura = Math.max(0, w - 2 * pad)
  const altura = Math.max(0, h - 2 * pad)
  return { x: (l - largura) / 2, y: (a - altura) / 2 + dy, largura, altura }
}
