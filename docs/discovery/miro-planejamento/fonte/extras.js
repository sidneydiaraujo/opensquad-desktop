// Procurar, exportar imagem, apresentar os frames e colar lista: o que abre por cima da lousa.
import { areaTexto, caminhoForma } from '../../../../src/renderer/src/lousa/blocos/formas'
import { colarLista, escolher } from './acoes.js'
import { L, bloco, dentro, escolhidos, ocultos } from './estado.js'
import { lerLista, temRecuo } from './lista.js'
import { areaDe, avisar, caminhoSeta, desenhar, enquadrar, ETIQUETAS, irPara, meioDaTela, q } from './tela.js'

// ---- procurar ----
const plano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
let vistaAntes
export function abrirBusca(termo = '') { const c = q('#busca'); if (c.hidden) vistaAntes = { ...L.vista }; c.hidden = false; const i = q('input', c); i.value = termo || i.value; i.focus(); i.select(); procurar() }
export function fecharBusca() { q('#busca').hidden = true; const a = L.achados; L.achados = null; if (a?.ids.length) escolher(a.ids[a.i]); else if (vistaAntes) irPara(vistaAntes); desenhar() }
export function procurar() {
  const termo = plano(q('#busca input').value.trim())
  const ids = termo ? L.blocos.filter((b) => plano([b.texto, ...b.etiquetas].join(' ')).includes(termo)).map((b) => b.id) : []
  L.achados = { termo, ids, i: 0 }; mostrarAchado()
}
export function andarBusca(d) { const a = L.achados; if (a?.ids.length) { a.i = (a.i + d + a.ids.length) % a.ids.length; mostrarAchado() } }
function mostrarAchado() {
  const a = L.achados
  q('#busca output').textContent = !a.termo ? '' : a.ids.length ? `${a.i + 1} de ${a.ids.length}` : 'nada'
  if (a.ids.length) {
    // o achado pode estar num ramo recolhido: abre os ramos ate ele aparecer
    for (let i = 0; i < 50 && ocultos().has(a.ids[a.i]); i++) L.blocos.filter((b) => b.recolhido && !ocultos().has(b.id)).forEach((b) => (b.recolhido = false))
    enquadrar([bloco(a.ids[a.i])], { folga: 520, maximo: Math.max(0.9, Math.min(1.2, L.vista.z)) })
  }
  desenhar()
}

// ---- exportar ----
const cor = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim()
function quebrar(g, texto, larg) {
  return texto.split('\n').flatMap((l) => { const s = ['']; for (const p of l.split(' ')) { const t = s.at(-1) ? s.at(-1) + ' ' + p : p; if (g.measureText(t).width <= larg || !s.at(-1)) s[s.length - 1] = t; else s.push(p) } return s })
}
export function pintarImagem(f, escala = 2, fundo = true) {
  const m = 24; const topo = f.letra * 1.700
  const c = document.createElement('canvas'); c.width = (f.w + 2 * m) * escala; c.height = (f.h + 2 * m + topo) * escala
  const g = c.getContext('2d'); g.scale(escala, escala)
  if (fundo) { g.fillStyle = cor('--papel'); g.fillRect(0, 0, c.width, c.height) }
  g.translate(m - f.x, m + topo - f.y)
  g.font = `600 ${f.letra}px Bahnschrift, "Segoe UI"`; g.fillStyle = cor('--tinta'); g.fillText(f.texto, f.x, f.y - 10)
  const fora = ocultos(); const bs = L.blocos.filter((b) => b.tipo !== 'frame' && dentro(f, b) && !fora.has(b.id)); const ids = new Set(bs.map((b) => b.id))
  for (const s of L.setas) {
    if (!ids.has(s.de) || !ids.has(s.para)) continue
    const { d, meio } = caminhoSeta(s); const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', d)
    const t = el.getTotalLength(); const tinta = cor(`--bloco-contorno-${s.cor}`)
    g.strokeStyle = g.fillStyle = tinta; g.lineWidth = 2; g.lineCap = 'round'; g.setLineDash({ cheio: [], tracejado: [7, 5], pontilhado: [1, 5] }[s.traco]); g.stroke(new Path2D(d)); g.setLineDash([])
    for (const [tipo, a, b] of [[s.fim, t, t - 8], [s.ini, 0, 8]]) {
      const [p, k] = [el.getPointAtLength(a), el.getPointAtLength(b)]
      g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.y - k.y, p.x - k.x))
      const mk = q(`#p-${tipo} path`); if (mk) { g.translate(-Number(mk.parentNode.getAttribute('refX')) * 1.7, -5 * 1.7); g.scale(1.7, 1.7); const pt = new Path2D(mk.getAttribute('d')); if (mk.getAttribute('fill') === 'none') { g.lineWidth = 1.5; g.stroke(pt) } else g.fill(pt) }
      g.restore()
    }
    if (s.rotulo) { g.font = '12px "Segoe UI"'; const w = g.measureText(s.rotulo).width + 16; g.fillStyle = cor('--papel'); g.beginPath(); g.roundRect(meio.x - w / 2, meio.y - 10, w, 20, 10); g.fill(); g.fillStyle = cor('--tinta'); g.textAlign = 'center'; g.fillText(s.rotulo, meio.x, meio.y + 4); g.textAlign = 'left' }
  }
  for (const b of bs) {
    g.save(); g.translate(b.x, b.y)
    if (b.tipo === 'forma') { const p = new Path2D(caminhoForma(b.forma, b.w, b.h, 1)); if (!b.vazada) { g.fillStyle = cor(`--bloco-${b.cor}`); g.fill(p) } g.strokeStyle = cor(`--bloco-contorno-${b.borda}`); g.lineWidth = 1.5; g.stroke(p) }
    if (b.tipo === 'sticky') { g.fillStyle = cor(`--bloco-${b.cor}`); g.beginPath(); g.roundRect(0, 0, b.w, b.h, 3); g.fill() }
    const el = q(`.bloco[data-id="${b.id}"] .texto`); const px = parseFloat(el.style.fontSize); const alt = px * 1.300
    g.font = `${b.negrito ? 700 : 400} ${px}px ${b.tipo === 'sticky' ? 'Caveat' : 'Inter'}`; g.fillStyle = cor(b.tipo === 'texto' || b.vazada ? '--tinta' : '--nota-tx'); g.textBaseline = 'middle'
    const a = b.tipo === 'forma' ? (({ x, y, largura, altura }) => ({ x, y, w: largura, h: altura }))(areaTexto(b.forma, b.w, b.h)) : areaDe(b)
    const ls = quebrar(g, b.texto, a.w); const y0 = b.tipo === 'forma' ? a.y + (a.h - ls.length * alt) / 2 : a.y
    g.textAlign = b.tipo === 'forma' ? 'center' : 'left'; ls.forEach((l, i) => g.fillText(l, b.tipo === 'forma' ? a.x + a.w / 2 : a.x, y0 + alt * (i + 0.5)))
    let ex = 8; g.textAlign = 'left'; g.font = '600 10px "Segoe UI"'
    for (const e of b.etiquetas) { const w = g.measureText(e).width + 22; g.fillStyle = cor('--papel'); g.beginPath(); g.roundRect(ex, b.h - 9, w, 18, 9); g.fill(); g.strokeStyle = cor('--linha-forte'); g.lineWidth = 1; g.stroke(); g.fillStyle = cor(`--bloco-contorno-${ETIQUETAS[e] ?? 'cinza'}`); g.beginPath(); g.arc(ex + 9, b.h, 3, 0, 7); g.fill(); g.fillStyle = cor('--tinta'); g.fillText(e, ex + 16, b.h + 0.5); ex += w + 4 }
    g.restore()
  }
  return c
}
export async function exportar() {
  const f = escolhidos().find((b) => b.tipo === 'frame'); if (!f) return
  await document.fonts.ready
  const j = q('#imagem'); let fundo = true; let tela
  const refazer = () => { tela = pintarImagem(f, 2, fundo); q('.previa', j).replaceChildren(tela); q('.medida', j).textContent = `${tela.width} × ${tela.height} px` }
  refazer(); j.showModal()
  q('[data-fundo]', j).onclick = (e) => { fundo = !fundo; e.currentTarget.setAttribute('aria-pressed', String(!fundo)); refazer() }
  q('[data-copiar]', j).onclick = async () => { try { const blob = await new Promise((r) => tela.toBlob(r)); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); avisar('Imagem copiada. É só colar no chat, no documento ou no e-mail.'); j.close() } catch { avisar('Este navegador não deixou copiar. Use Baixar.') } }
  q('[data-baixar]', j).onclick = () => { const a = document.createElement('a'); a.download = `${f.texto || 'frame'}.png`; a.href = tela.toDataURL('image/png'); a.click() }
}

// ---- apresentar ----
const ordem = () => L.blocos.filter((b) => b.tipo === 'frame').sort((a, b) => (Math.abs(a.y - b.y) > 200 ? a.y - b.y : a.x - b.x))
let volta
export function apresentar() {
  const fs = ordem(); if (!fs.length) return avisar('Crie um frame: cada frame vira uma página da apresentação.')
  volta = { ...L.vista }
  const i = Math.max(0, fs.findIndex((f) => L.sel.has(f.id)))
  escolher(); L.apresentando = { i }; document.body.classList.add('apresentando'); desenhar(); slide(0)
}
export function slide(d) {
  const fs = ordem(); const a = L.apresentando; a.i = Math.min(fs.length - 1, Math.max(0, a.i + d))
  const f = fs[a.i]
  q('#palco .conta').textContent = `${a.i + 1} de ${fs.length}`; q('#palco .nome').textContent = f.texto
  q('[data-slide="-1"]').disabled = a.i === 0; q('[data-slide="1"]').disabled = a.i === fs.length - 1
  Object.assign(q('#foco').style, { left: f.x + 'px', top: f.y + 'px', width: f.w + 'px', height: f.h + 'px' })
  return enquadrar([f], { folga: 20, maximo: 3, ms: 520, area: { x: 30, y: 60, w: innerWidth - 60, h: innerHeight - 150 } })
}
export function sairDoPalco() { L.apresentando = null; document.body.classList.remove('apresentando'); desenhar(); irPara(volta) }

// ---- colar lista ----
export function perguntarLista(texto, em = meioDaTela()) {
  const itens = lerLista(texto); const c = q('#colar')
  const op = (como, nome, dica) => `<button type="button" data-como="${como}"><b>${nome}</b><span>${dica}</span></button>`
  c.innerHTML = `<p>${itens.length} itens colados</p>` + (temRecuo(itens) ? op('esquema', 'Esquema ligado', 'O recuo da lista vira as setas') : '') + op('stickies', 'Um sticky por linha', 'Prontos para mover e agrupar') + op('um', 'Um bloco só', 'Como é hoje')
  c.hidden = false
  c.onclick = (e) => { const b = e.target.closest('[data-como]'); if (b) { c.hidden = true; colarLista(texto, b.dataset.como, em); setTimeout(() => enquadrar(), 450) } }
  q('button', c).focus()
}
export function abrirCampoLista() { const j = q('#lista'); j.showModal(); q('textarea', j).focus() }
