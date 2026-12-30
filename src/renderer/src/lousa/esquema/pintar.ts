// O frame num canvas (Fatia 53). Le da propria tela o que ela ja resolveu (cor, fonte, onde cada linha quebrou), entao a
// imagem sai igual ao que se ve, no tema atual, sem repetir a conta de layout.
import { tituloDoFrame, type Bloco, type Caixa, type Conector } from '../../../../shared/blocos'
import { PX_CONTORNO, contornoDoBloco, riscos } from '../../../../shared/blocos/contorno'
import { DESENHO, ALTURA_PONTA } from '../blocos/pontasDeSeta'
import { pontaDaSeta } from '../blocos/opcoesConector'

const MARGEM = 24
/** O Chromium nao pinta canvas muito maior que isto. */
const LADO_MAXIMO = 8000

const noDaTela = (id: string): HTMLElement | null => document.querySelector(`.react-flow__node[data-id="${CSS.escape(id)}"]`)
const doTema = (nome: string): string => getComputedStyle(document.documentElement).getPropertyValue(nome).trim()

/** De px da janela para o lugar na lousa, a partir do canto do bloco. */
interface Regua {
  x(v: number): number
  y(v: number): number
  zoom: number
}
function regua(el: HTMLElement, c: Caixa): Regua {
  const r = el.getBoundingClientRect()
  const zoom = r.width / Math.max(1, el.offsetWidth)
  return { zoom, x: (v) => (v - r.left) / zoom + c.x, y: (v) => (v - r.top) / zoom + c.y }
}

/** Um texto da tela, linha por linha: letras com o mesmo topo estao na mesma linha. */
function pintarTexto(g: CanvasRenderingContext2D, no: Text, r: Regua): void {
  const pai = no.parentElement
  if (!pai || no.data.trim() === '') return
  const e = getComputedStyle(pai)
  g.font = `${e.fontStyle} ${e.fontWeight} ${e.fontSize} ${e.fontFamily}`
  g.fillStyle = e.color
  const linhas: Array<{ texto: string; x: number; topo: number }> = []
  const faixa = document.createRange()
  let i = 0
  for (const letra of no.data) {
    faixa.setStart(no, i)
    i += letra.length
    faixa.setEnd(no, i)
    const q = faixa.getClientRects()[0]
    if (!q || q.width === 0) continue
    const atual = linhas[linhas.length - 1]
    if (atual && Math.abs(atual.topo - q.top) < q.height / 2) atual.texto += letra
    else linhas.push({ texto: letra, x: q.left, topo: q.top })
  }
  const sobe = g.measureText('M').fontBoundingBoxAscent
  for (const l of linhas) g.fillText(l.texto, r.x(l.x), r.y(l.topo) + sobe)
}

/** Os pontos e numeros das listas em markdown nao sao texto na pagina. */
function pintarMarcas(g: CanvasRenderingContext2D, el: HTMLElement, r: Regua): void {
  for (const li of el.querySelectorAll('li')) {
    const e = getComputedStyle(li)
    const lista = li.parentElement
    const marca = lista?.tagName === 'OL' ? `${[...lista.children].indexOf(li) + 1}.` : '•'
    g.font = `${e.fontSize} ${e.fontFamily}`
    g.fillStyle = e.color
    const q = li.getBoundingClientRect()
    g.fillText(marca, r.x(q.left) - g.measureText(marca).width - 6, r.y(q.top) + g.measureText('M').fontBoundingBoxAscent)
  }
}

function pintarEtiquetas(g: CanvasRenderingContext2D, el: HTMLElement, r: Regua): void {
  for (const ficha of el.querySelectorAll<HTMLElement>(':scope > .bloco-fichas > .bloco-ficha')) {
    const q = ficha.getBoundingClientRect()
    const [x, y, l, a] = [r.x(q.left), r.y(q.top), q.width / r.zoom, q.height / r.zoom]
    g.beginPath()
    g.roundRect(x, y, l, a, a / 2)
    g.fillStyle = getComputedStyle(ficha).backgroundColor
    g.fill()
    g.lineWidth = 1
    g.strokeStyle = getComputedStyle(ficha).borderTopColor
    g.stroke()
    const bola = ficha.querySelector('i')
    if (bola) {
      g.beginPath()
      g.arc(x + 10, y + a / 2, 3, 0, Math.PI * 2)
      g.fillStyle = getComputedStyle(bola).backgroundColor
      g.fill()
    }
    for (const n of ficha.childNodes) if (n instanceof Text) pintarTexto(g, n, r)
  }
}

function textosDe(el: Element): Text[] {
  const anda = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const saida: Text[] = []
  while (anda.nextNode()) saida.push(anda.currentNode as Text)
  return saida
}

/** Espessura e traco do contorno (Fatia 55). Quem chama ja guardou o estado do canvas. */
function riscar(g: CanvasRenderingContext2D, b: Bloco): void {
  const linha = contornoDoBloco(b)
  if (!linha) return
  g.lineWidth = PX_CONTORNO[linha.espessura]
  g.lineCap = linha.traco === 'pontilhado' ? 'round' : 'butt'
  g.setLineDash(riscos(linha))
}

function pintarBloco(g: CanvasRenderingContext2D, b: Bloco): void {
  const el = noDaTela(b.id)
  const corpo = el?.querySelector<HTMLElement>(':scope > .bloco')
  if (!el || !corpo) return
  const [c, r] = [b.caixa, regua(el, b.caixa)]
  g.save()
  if (b.tipo === 'forma') {
    const caminho = corpo.querySelector('path')
    if (caminho) {
      const e = getComputedStyle(caminho)
      const p = new Path2D()
      p.addPath(new Path2D(caminho.getAttribute('d') ?? ''), new DOMMatrix().translate(c.x, c.y))
      if (!b.vazada) {
        g.fillStyle = e.fill
        g.fill(p)
      }
      g.strokeStyle = e.stroke
      riscar(g, b)
      g.lineJoin = 'round'
      g.stroke(p)
    }
  } else {
    const e = getComputedStyle(corpo)
    g.beginPath()
    g.roundRect(c.x, c.y, c.largura, c.altura, b.tipo === 'frame' ? 6 : 3)
    if (b.tipo !== 'texto') {
      g.fillStyle = e.backgroundColor
      g.fill()
    }
    if (b.tipo === 'frame') {
      g.strokeStyle = e.borderTopColor
      riscar(g, b)
      g.stroke()
      g.setLineDash([])
    } else g.clip() // sticky e texto rolam por dentro: o que passa da caixa nao se ve
  }
  if (b.tipo === 'texto') pintarMarcas(g, corpo, r)
  const titulo = b.tipo === 'frame' ? tituloDoFrame(b) && el.querySelector('.bloco-frame-titulo') : corpo
  if (titulo) for (const t of textosDe(titulo)) pintarTexto(g, t, r)
  g.restore()
  pintarEtiquetas(g, el, r)
}

function pintarPonta(g: CanvasRenderingContext2D, c: Conector, qual: 'de' | 'para', caminho: SVGPathElement): void {
  const ponta = pontaDaSeta(c, qual)
  if (ponta === 'nenhuma') return
  const { largura, ref, d, traco, escala } = DESENHO[ponta]
  const t = caminho.getTotalLength()
  const [p, antes] = qual === 'para' ? [t, t - 6] : [0, 6]
  const [a, b] = [caminho.getPointAtLength(p), caminho.getPointAtLength(antes)]
  const k = (ALTURA_PONTA[c.espessura ?? 'media'] * escala) / 10
  g.save()
  g.translate(a.x, a.y)
  g.rotate(Math.atan2(a.y - b.y, a.x - b.x))
  g.scale(k, k)
  g.translate(-Math.min(ref, largura), -5)
  if (traco) {
    g.lineWidth = traco
    g.lineCap = g.lineJoin = 'round'
    g.stroke(new Path2D(d))
  } else g.fill(new Path2D(d))
  g.restore()
}

function pintarSeta(g: CanvasRenderingContext2D, c: Conector): void {
  const caminho = document.querySelector<SVGPathElement>(`.react-flow__edge[data-id="${CSS.escape(c.id)}"] path.react-flow__edge-path`)
  if (!caminho) return
  const e = getComputedStyle(caminho)
  g.save()
  g.strokeStyle = g.fillStyle = e.stroke
  g.lineWidth = parseFloat(e.strokeWidth)
  if (c.traco === 'pontilhado') g.lineCap = 'round'
  const tracejado = e.strokeDasharray === 'none' ? [] : e.strokeDasharray.split(/[ ,]+/).map(parseFloat)
  g.setLineDash(tracejado)
  g.stroke(new Path2D(caminho.getAttribute('d') ?? ''))
  g.setLineDash([])
  pintarPonta(g, c, 'de', caminho)
  pintarPonta(g, c, 'para', caminho)
  g.restore()
}

/** A pilula com o texto da seta; o lugar vem da transformacao que a tela ja calculou. */
function pintarRotulo(g: CanvasRenderingContext2D, c: Conector, r: Regua): void {
  const el = document.querySelector<HTMLElement>(`.rotulo-conector[data-conector="${CSS.escape(c.id)}"]`)
  if (!el || !c.rotulo) return
  const q = el.getBoundingClientRect()
  const a = q.height / r.zoom
  g.beginPath()
  g.roundRect(r.x(q.left), r.y(q.top), q.width / r.zoom, a, a / 2)
  g.fillStyle = getComputedStyle(el).backgroundColor
  g.fill()
  g.lineWidth = 1
  g.strokeStyle = getComputedStyle(el).borderTopColor
  g.stroke()
  for (const t of textosDe(el)) pintarTexto(g, t, r)
}

/** A imagem do frame com os blocos que estao inteiros nele e as setas entre eles. Terminais ficam de fora. */
export function pintarFrame(frame: Extract<Bloco, { tipo: 'frame' }>, dentro: Bloco[], conectores: readonly Conector[], fundo: boolean): HTMLCanvasElement {
  const f = frame.caixa
  const letra = 12 * (frame.escala ?? 1)
  const topo = tituloDoFrame(frame) ? letra * 2.2 : 0
  const [largura, altura] = [f.largura + 2 * MARGEM, f.altura + 2 * MARGEM + topo]
  const escala = Math.min(2, LADO_MAXIMO / Math.max(largura, altura))
  const tela = document.createElement('canvas')
  tela.width = Math.round(largura * escala)
  tela.height = Math.round(altura * escala)
  const g = tela.getContext('2d')
  const no = noDaTela(frame.id)
  if (!g || !no) return tela
  g.scale(escala, escala)
  if (fundo) {
    g.fillStyle = doTema('--papel')
    g.fillRect(0, 0, largura, altura)
  }
  g.translate(MARGEM - f.x, MARGEM + topo - f.y)
  const r = regua(no, f)
  g.fillStyle = doTema('--tinta')
  g.font = `600 ${letra * 1.25}px ${getComputedStyle(document.documentElement).getPropertyValue('--f-titulo') || 'sans-serif'}`
  g.fillText(tituloDoFrame(frame), f.x, f.y - letra * 0.7)
  const aVista = dentro.filter((b) => noDaTela(b.id)).sort((a, b) => a.z - b.z)
  const ids = new Set(aVista.map((b) => b.id))
  const presa = (p: Conector['de']): boolean =>
    p.tipo === 'bloco' ? ids.has(p.id) : p.tipo === 'livre' && p.x >= f.x && p.x <= f.x + f.largura && p.y >= f.y && p.y <= f.y + f.altura
  const setas = conectores.filter((c) => presa(c.de) && presa(c.para))
  // a mesma ordem da lousa: blocos, setas por cima, rotulos por ultimo
  for (const b of aVista) pintarBloco(g, b)
  for (const c of setas) pintarSeta(g, c)
  for (const c of setas) pintarRotulo(g, c, r)
  return tela
}
