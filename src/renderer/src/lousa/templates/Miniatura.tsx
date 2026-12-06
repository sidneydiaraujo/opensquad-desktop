// Miniatura de um template (T41.3): as caixas e as cores reais, em escala para caber em 160x96. So desenho.
import type { CSSProperties, JSX } from 'react'
import { tamanhoDo } from '../../../../shared/templates/instanciar'
import type { BlocoModelo, Template } from '../../../../shared/templates/tipo'

const L = 160
const A = 96
const MARGEM = 6

const cor = (nome: string): string => `var(--bloco-${nome})`
// var() so vale com certeza no style, nao no atributo do SVG
const tinta = (fundo: string, borda: string): CSSProperties => ({ fill: cor(fundo), fillOpacity: 0.35, stroke: cor(borda) })

function Peca({ b }: { b: BlocoModelo }): JSX.Element {
  const { x, y, largura: w, altura: h } = b.caixa
  if (b.tipo === 'frame') {
    return <rect x={x} y={y} width={w} height={h} rx={12} style={{ fill: cor(b.cor), fillOpacity: 0.1, stroke: cor(b.cor), strokeOpacity: 0.7 }} />
  }
  if (b.tipo === 'texto') {
    // texto solto: duas linhas de "escrita"
    const meio = y + h / 2
    return (
      <g style={{ stroke: 'var(--apagado)' }} strokeLinecap="round">
        <line x1={x} y1={meio - h / 6} x2={x + w * 0.9} y2={meio - h / 6} />
        <line x1={x} y1={meio + h / 6} x2={x + w * 0.6} y2={meio + h / 6} />
      </g>
    )
  }
  if (b.tipo === 'sticky') return <rect x={x} y={y} width={w} height={h} rx={4} style={{ fill: cor(b.cor) }} />
  if (b.forma === 'elipse') return <ellipse cx={x + w / 2} cy={y + h / 2} rx={w / 2} ry={h / 2} style={tinta(b.cor, b.borda)} />
  if (b.forma === 'losango') {
    const pontos = `${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}`
    return <polygon points={pontos} style={tinta(b.cor, b.borda)} />
  }
  const rx = b.forma === 'arredondado' ? Math.min(w, h) / 4 : 4
  return <rect x={x} y={y} width={w} height={h} rx={rx} style={tinta(b.cor, b.borda)} />
}

export function Miniatura({ template }: { template: Template }): JSX.Element {
  const { largura, altura } = tamanhoDo(template)
  const escala = Math.min((L - 2 * MARGEM) / largura, (A - 2 * MARGEM) / altura)
  const dx = (L - largura * escala) / 2
  const dy = (A - altura * escala) / 2
  const centro = new Map(template.blocos.map((b) => [b.chave, { x: b.caixa.x + b.caixa.largura / 2, y: b.caixa.y + b.caixa.altura / 2 }]))
  // traco de ~1 px na tela, qualquer que seja a escala
  const traco = 1 / escala
  const frames = template.blocos.filter((b) => b.tipo === 'frame')
  const outros = template.blocos.filter((b) => b.tipo !== 'frame')
  return (
    <svg className="miniatura" width={L} height={A} viewBox={`0 0 ${L} ${A}`} aria-hidden="true">
      <g transform={`translate(${dx} ${dy}) scale(${escala})`} strokeWidth={traco}>
        {frames.map((b) => <Peca key={b.chave} b={b} />)}
        <g style={{ stroke: 'var(--apagado)' }} strokeWidth={traco * 1.2}>
          {template.ligacoes.map((l) => {
            const de = centro.get(l.de)!
            const para = centro.get(l.para)!
            return <line key={`${l.de}-${l.para}`} x1={de.x} y1={de.y} x2={para.x} y2={para.y} />
          })}
        </g>
        {outros.map((b) => <Peca key={b.chave} b={b} />)}
      </g>
    </svg>
  )
}
