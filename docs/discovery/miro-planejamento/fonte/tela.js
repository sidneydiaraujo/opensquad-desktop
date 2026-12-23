// Desenha o documento na lousa. Um elemento por bloco, reaproveitado (o campo de escrever sobrevive ao redesenho).
import { tracar } from '../../../../src/renderer/src/lousa/blocos/caminho'
import { areaTexto, caminhoForma } from '../../../../src/renderer/src/lousa/blocos/formas'
import { L, bloco, caixaDe, escolhidos, filhosDe, guardar, ocultos, quantosEsconde } from './estado.js'
import { desenharBarras } from './barra.js'
import { icone } from './icones.js'

export const q = (s, d = document) => d.querySelector(s)
export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
export const ETIQUETAS = { Feito: 'verde', Fazendo: 'azul', 'Dúvida': 'laranja', Urgente: 'vermelho' }
const els = new Map()

export function desenharVista() {
  const { x, y, z } = L.vista
  q('#mundo').style.transform = `translate(${x}px,${y}px) scale(${z})`
  q('#mundo').style.setProperty('--iz', 1 / z)
  q('#lousa').style.backgroundPosition = `${x}px ${y}px`
  q('#lousa').style.backgroundSize = `${22 * z}px ${22 * z}px`
  q('#zoom-num').textContent = `${Math.round(z * 100)}%`
  desenharBarras()
}

const ajuste = new Map()
/** Maior letra que cabe, ate a escolhida (minimo 8 px). */
function letraQueCabe(b, el, area) {
  const chave = [b.texto, area.w, area.h, b.letra, b.negrito, b.tipo, document.fonts.status].join('|')
  if (ajuste.get(b.id)?.chave === chave) return ajuste.get(b.id).px
  let [a, z] = [8, b.letra]
  while (a < z) { const m = Math.ceil((a + z) / 2); el.style.fontSize = m + 'px'; if (el.scrollHeight <= area.h + 1 && el.scrollWidth <= area.w + 1) a = m; else z = m - 1 }
  ajuste.set(b.id, { chave, px: a })
  return a
}
export const areaDe = (b) => {
  if (b.tipo === 'forma') { const a = areaTexto(b.forma, b.w, b.h); return { x: a.x, y: a.y, w: a.largura, h: a.altura } }
  const m = b.tipo === 'sticky' ? 10 : 0
  return { x: m, y: m, w: b.w - 2 * m, h: b.h - 2 * m }
}

function desenharBloco(b) {
  let el = els.get(b.id)
  if (!el) {
    el = document.createElement('div')
    el.dataset.id = b.id
    el.innerHTML = '<svg class="fundo"></svg><div class="texto"></div><div class="fichas"></div>' +
      ['cima', 'direita', 'baixo', 'esquerda'].map((l) => `<i class="bolinha ${l}" data-lado="${l}"></i>`).join('') +
      ['no', 'ne', 'se', 'so'].map((l) => `<i class="alca ${l}" data-alca="${l}"></i>`).join('') +
      ['cima', 'direita', 'baixo', 'esquerda'].map((l) => `<i class="borda ${l}"></i>`).join('') + '<button class="ramo" data-ramo></button><span class="tranca"></span>'
    els.set(b.id, el)
    q('#blocos').append(el)
  }
  const sel = L.sel.has(b.id)
  const achado = L.achados ? (L.achados.ids[L.achados.i] === b.id ? ' achado atual' : L.achados.ids.includes(b.id) ? ' achado' : L.achados.termo ? ' apagado' : '') : ''
  el.className = `bloco b-${b.tipo} cor-${b.cor}${sel ? ' sel' : ''}${sel && L.sel.size === 1 && !b.travado ? ' so' : ''}${b.travado ? ' travado' : ''}${b.vazada ? ' vazada' : ''}${b.id === L.editando ? ' editando' : ''}${b.recolhido ? ' recolhido' : ''}${achado}`
  Object.assign(el.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' })
  const svg = q('.fundo', el)
  svg.innerHTML = b.tipo === 'forma' ? `<path d="${caminhoForma(b.forma, b.w, b.h, 1)}" fill="${b.vazada ? 'transparent' : `var(--bloco-${b.cor})`}" stroke="var(--bloco-contorno-${b.borda})" stroke-width="1.5" stroke-linejoin="round"/>` : ''
  const t = q('.texto', el)
  const area = areaDe(b)
  if (t.textContent !== b.texto) t.textContent = b.texto
  t.style.fontWeight = b.negrito ? 700 : 400
  if (b.tipo === 'frame') { t.style.cssText = `font-size:${b.letra}px;font-weight:${b.negrito ? 700 : 600}` } else {
    Object.assign(t.style, { left: area.x + 'px', width: area.w + 'px', top: area.y + 'px', height: 'auto' })
    const px = b.caber ? letraQueCabe(b, t, area) : b.letra
    t.style.fontSize = px + 'px'
    if (b.tipo === 'forma') t.style.top = area.y + Math.max(0, (area.h - t.offsetHeight) / 2) + 'px'
  }
  q('.fichas', el).innerHTML = b.etiquetas.map((e) => `<span class="ficha"><i style="background:var(--bloco-contorno-${ETIQUETAS[e] ?? 'cinza'})"></i>${esc(e)}</span>`).join('')
  const ramo = q('.ramo', el)
  const tem = b.tipo !== 'frame' && filhosDe(b.id).length > 0
  ramo.hidden = !tem
  if (tem) { ramo.textContent = b.recolhido ? `+${quantosEsconde(b.id)}` : '−'; ramo.title = b.recolhido ? 'Mostrar o ramo' : 'Recolher o ramo' }
  q('.tranca', el).innerHTML = b.travado ? icone('cadeado', 12) : ''
}

const caixa = (b, lado) => ({ ...(lado ? { lado, em: 0.5 } : {}), caixa: { cx: b.x + b.w / 2, cy: b.y + b.h / 2, largura: b.w, altura: b.h }, forma: b.tipo === 'forma' ? b.forma : undefined })
export const caminhoSeta = (s) => tracar({ estilo: s.estilo, dobra: s.dobra ?? undefined }, caixa(bloco(s.de), s.ladoDe), caixa(bloco(s.para), s.ladoPara))
const TRACO = { cheio: '', tracejado: '7 5', pontilhado: '1 5' }
export function desenharSetas(fora = ocultos()) {
  let linhas = ''; let rotulos = ''
  for (const s of L.setas) {
    if (fora.has(s.de) || fora.has(s.para) || !bloco(s.de) || !bloco(s.para)) continue
    const { d, meio } = caminhoSeta(s)
    const cor = `var(--bloco-contorno-${s.cor})`
    linhas += `<g class="seta${L.seta === s.id ? ' sel' : ''}" data-seta="${s.id}"><path class="toque" d="${d}"/><path class="linha" d="${d}" style="stroke:${L.seta === s.id ? 'var(--marca)' : cor}" stroke-dasharray="${TRACO[s.traco]}" marker-start="url(#p-${s.ini})" marker-end="url(#p-${s.fim})"/></g>`
    if (s.rotulo) rotulos += `<span class="rotulo" data-seta="${s.id}" style="left:${meio.x}px;top:${meio.y}px">${esc(s.rotulo)}</span>`
  }
  q('#linhas').innerHTML = linhas
  q('#rotulos').innerHTML = rotulos
}

export function desenhar() {
  const vivos = new Set(L.blocos.map((b) => b.id))
  for (const [id, el] of els) if (!vivos.has(id)) { el.remove(); els.delete(id); ajuste.delete(id) }
  const fora = ocultos()
  for (const [id, el] of els) el.hidden = fora.has(id) // antes de medir o texto: escondido mede zero
  L.blocos.forEach((b) => { if (b.id !== L.editando || !q('textarea', els.get(b.id) ?? document.createElement('i'))) desenharBloco(b); els.get(b.id).hidden = fora.has(b.id) })
  desenharSetas(fora)
  const g = escolhidos()
  const gs = new Set(g.map((b) => b.grupo))
  const cg = q('#caixa-grupo')
  cg.hidden = !(g.length > 1)
  if (!cg.hidden) { const c = caixaDe(g); cg.className = gs.size === 1 && !gs.has(null) ? 'agrupado' : ''; Object.assign(cg.style, { left: c.x - 8 + 'px', top: c.y - 8 + 'px', width: c.w + 16 + 'px', height: c.h + 16 + 'px' }) }
  q('#lousa').classList.toggle('mao', L.modo === 'mover' && !L.ferramenta)
  q('#lousa').classList.toggle('armada', !!L.ferramenta || L.pincel)
  desenharVista()
}

// ---- escrever ----
export function editar(id) {
  const b = bloco(id); if (!b || b.travado) return
  if (L.editando && L.editando !== id) fecharEdicao()
  desenhar()
  L.editando = id
  const el = els.get(id); el.classList.add('editando')
  const t = document.createElement('textarea')
  t.value = b.texto; t.dataset.antes = b.texto
  t.setAttribute('aria-label', 'Texto do bloco')
  const a = b.tipo === 'frame' ? { x: 0, y: -b.letra * 1.700, w: Math.min(b.w, 360), h: b.letra * 1.500 } : areaDe(b)
  Object.assign(t.style, { left: a.x + 'px', top: a.y + 'px', width: Math.max(40, a.w) + 'px', height: Math.max(b.letra * 1.300, a.h) + 'px', fontSize: b.letra + 'px', fontWeight: b.negrito ? 700 : 400 })
  if (b.tipo === 'forma') { const meio = () => { t.style.paddingTop = 0; const s = t.scrollHeight; t.style.paddingTop = Math.max(0, (a.h - (t.value ? Math.min(s, t.value.split('\n').length * b.letra * 1.300) : b.letra * 1.300)) / 2) + 'px' }; t.addEventListener('input', meio); meio() }
  el.append(t)
  desenharBarras()
  t.focus({ preventScroll: true }); t.select()
  t.addEventListener('blur', () => { if (L.editando === id) { fecharEdicao(); desenhar() } })
}
export function fecharEdicao() {
  const id = L.editando; if (!id) return
  const b = bloco(id); const t = q('textarea', els.get(id))
  L.editando = null
  if (t) { if (b && t.value.trim() !== b.texto) { guardar(); b.texto = t.value.trim(); if (b.tipo === 'texto') b.h = Math.max(b.letra * 1.300, b.texto.split('\n').length * b.letra * 1.300) } t.remove() }
}

// ---- movimento e vista ----
const parado = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const andar = (ms, passo, fim) => { if (ms <= 0 || parado() || document.hidden) { passo(1); fim?.(); return Promise.resolve() } const t0 = performance.now(); return new Promise((ok) => { const f = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); passo(1 - (1 - k) ** 3); if (k < 1) requestAnimationFrame(f); else { fim?.(); ok() } }; requestAnimationFrame(f) }) }
/** Leva os blocos ate o destino; o documento ja nasce no lugar certo e so a tela desliza. */
export function animar(destino) {
  const itens = [...destino].map(([id, p]) => ({ b: bloco(id), p, de: { x: bloco(id).x, y: bloco(id).y } })).filter((i) => i.b)
  itens.forEach(({ b, p }) => Object.assign(b, p)); desenhar()
  return andar(420, (k) => {
    for (const { b, p, de } of itens) { const el = els.get(b.id); if (el) el.style.transform = `translate(${(de.x - p.x) * (1 - k)}px,${(de.y - p.y) * (1 - k)}px)` }
    q('#linhas').style.opacity = q('#rotulos').style.opacity = k < 0.7 ? 0.15 : 1
  }, () => itens.forEach(({ b }) => els.get(b.id)?.style.removeProperty('transform')))
}
export function irPara(alvo, ms = 380) {
  const de = { ...L.vista }
  return andar(ms, (k) => { for (const c of ['x', 'y', 'z']) L.vista[c] = de[c] + (alvo[c] - de[c]) * k; desenharVista() })
}
export function enquadrar(bs = L.blocos, { folga = 90, maximo = 1.1, ms = 380, area = null } = {}) {
  if (!bs.length) return
  const c = caixaDe(bs); const r = q('#lousa').getBoundingClientRect()
  const a = area ?? { x: 80, y: 80, w: r.width - 80 - (document.body.classList.contains('sem-roteiro') ? 20 : 380), h: r.height - 150 }
  const z = Math.min(maximo, Math.max(0.15, Math.min(a.w / (c.w + folga), a.h / (c.h + folga))))
  return irPara({ z, x: a.x + a.w / 2 - (c.x + c.w / 2) * z, y: a.y + a.h / 2 - (c.y + c.h / 2) * z }, ms)
}
export const naLousa = (e) => { const r = q('#lousa').getBoundingClientRect(); return { x: (e.clientX - r.left - L.vista.x) / L.vista.z, y: (e.clientY - r.top - L.vista.y) / L.vista.z } }
export const meioDaTela = () => naLousa({ clientX: innerWidth / 2 - 200, clientY: innerHeight / 2 - 80 })

let relogio
export function avisar(texto, acoes = []) {
  const a = q('#aviso')
  a.innerHTML = `<span>${esc(texto)}</span>`
  acoes.forEach((x) => { const b = document.createElement('button'); b.textContent = x.nome; b.onclick = () => { a.hidden = true; x.fazer() }; a.append(b) })
  a.hidden = false
  clearTimeout(relogio); relogio = setTimeout(() => (a.hidden = true), acoes.length ? 9000 : 3600)
}
