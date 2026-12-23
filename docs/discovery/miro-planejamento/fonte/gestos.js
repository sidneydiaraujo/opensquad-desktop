// Mouse na lousa: escolher, arrastar, redimensionar, puxar seta, laco, desenhar bloco e zoom.
import { clonar, escolher, inserirNaSeta, ligar, mudar, recolher } from './acoes.js'
import { L, bate, bloco, dentro, escolhidos, fazBloco, fazSeta, guardar, ocultos, seta } from './estado.js'
import { avisar, caminhoSeta, desenhar, desenharVista, editar, fecharEdicao, naLousa, q } from './tela.js'

/** Clicou num bloco: o grupo dele vem junto, menos quando se entrou no grupo (dois cliques). */
const comGrupo = (b) => (b.grupo && L.noGrupo !== b.grupo ? L.blocos.filter((o) => o.grupo === b.grupo).map((o) => o.id) : [b.id])
const mais = q('#mais-na-seta')

function arrastar(e, mover, soltar) {
  const de = { x: e.clientX, y: e.clientY }; let andou = false
  const m = (v) => { if (!andou && Math.hypot(v.clientX - de.x, v.clientY - de.y) < 4) return; andou = true; mover(v, { x: (v.clientX - de.x) / L.vista.z, y: (v.clientY - de.y) / L.vista.z }) }
  const s = (v) => { removeEventListener('pointermove', m); removeEventListener('pointerup', s); removeEventListener('pointercancel', s); L.arrastando = false; soltar?.(v, andou); }
  addEventListener('pointermove', m); addEventListener('pointerup', s); addEventListener('pointercancel', s)
}
const blocoEm = (v, menos) => document.elementsFromPoint(v.clientX, v.clientY).map((x) => x.closest?.('.bloco')).find((x) => x && x.dataset.id !== menos)?.dataset.id

function panorama(e) { const v = { ...L.vista }; arrastar(e, (_, d) => { L.vista.x = v.x + d.x * v.z; L.vista.y = v.y + d.y * v.z; desenharVista() }) }

function moverBlocos(e, b, jaEra) {
  let base
  arrastar(e, (_, d) => {
    if (!base) {
      const vao = new Set(escolhidos().filter((o) => !o.travado))
      for (const f of [...vao]) if (f.tipo === 'frame') L.blocos.forEach((o) => { if (o !== f && !o.travado && dentro(f, o)) vao.add(o) })
      if (!vao.size) { avisar('Travado. Destrave na barra ou com Ctrl+Shift+L.'); base = []; return }
      guardar(); L.arrastando = true
      base = [...vao].map((o) => ({ o, x: o.x, y: o.y }))
    }
    const ids = new Set(base.map(({ o }) => o.id))
    L.setas.forEach((s) => { if (ids.has(s.de) !== ids.has(s.para)) s.ladoDe = s.ladoPara = null })
    base.forEach(({ o, x, y }) => { o.x = Math.round(x + d.x); o.y = Math.round(y + d.y) }); desenhar()
  }, (_, andou) => {
    if (!andou && jaEra && !e.ctrlKey && !e.shiftKey) { if (b.grupo && L.noGrupo !== b.grupo) { L.noGrupo = b.grupo; escolher(b.id); desenhar() } else if (L.sel.size === 1) editar(b.id); else { escolher(...comGrupo(b)); desenhar() } } else desenhar()
  })
}

function redimensionar(e, b, canto) {
  const o = { ...b }; guardar()
  arrastar(e, (_, d) => {
    L.arrastando = true
    if (canto.includes('e')) b.w = Math.max(40, o.w + d.x)
    if (canto.includes('o')) { b.w = Math.max(40, o.w - d.x); b.x = o.x + o.w - b.w }
    if (canto.startsWith('s')) b.h = Math.max(28, o.h + d.y)
    if (canto.startsWith('n')) { b.h = Math.max(28, o.h - d.y); b.y = o.y + o.h - b.h }
    desenhar()
  }, desenhar)
}

function puxarSeta(e, id, lado) {
  const previa = q('#previa')
  arrastar(e, (v) => {
    L.arrastando = true
    const b = bloco(id); const p = naLousa(v); const alvo = blocoEm(v, id)
    document.querySelectorAll('.bloco.mira').forEach((x) => x.classList.remove('mira'))
    if (alvo) q(`.bloco[data-id="${alvo}"]`).classList.add('mira')
    previa.setAttribute('d', `M ${b.x + b.w / 2} ${b.y + b.h / 2} L ${p.x} ${p.y}`)
  }, (v, andou) => {
    previa.setAttribute('d', ''); document.querySelectorAll('.bloco.mira').forEach((x) => x.classList.remove('mira'))
    if (!andou) { if (lado) clonar(id, lado); return }
    const alvo = blocoEm(v, id)
    if (alvo) return ligar(id, alvo)
    const p = naLousa(v); const n = fazBloco('sticky', p.x - 90, p.y - 65)
    guardar(); L.blocos.push(n); L.setas.push(fazSeta(id, n.id)); escolher(n.id); desenhar(); editar(n.id)
  })
}

function laco(e) {
  const r = q('#laco'); const de = naLousa(e); const antes = e.ctrlKey || e.shiftKey ? new Set(L.sel) : new Set()
  arrastar(e, (v) => {
    const p = naLousa(v); const c = { x: Math.min(de.x, p.x), y: Math.min(de.y, p.y), w: Math.abs(p.x - de.x), h: Math.abs(p.y - de.y) }
    r.hidden = false; Object.assign(r.style, { left: c.x + 'px', top: c.y + 'px', width: c.w + 'px', height: c.h + 'px' })
    const fora = ocultos()
    L.arrastando = true
    L.sel = new Set([...antes, ...L.blocos.filter((b) => !b.travado && !fora.has(b.id) && (b.tipo === 'frame' ? b.x > c.x && b.y > c.y && b.x + b.w < c.x + c.w && b.y + b.h < c.y + c.h : bate(b, c))).flatMap(comGrupo)]); desenhar()
  }, () => { r.hidden = true; desenhar() })
}

function desenharNovo(e) {
  const tipo = L.ferramenta; const de = naLousa(e); const r = q('#laco')
  if (tipo === 'seta') { const id = blocoEm(e); if (!id) return avisar('No protótipo a seta sai de um bloco. No app ela já pode ficar solta.'); L.ferramenta = null; desenhar(); return puxarSeta(e, id) }
  const c = {}
  arrastar(e, (v) => { const p = naLousa(v); Object.assign(c, { x: Math.min(de.x, p.x), y: Math.min(de.y, p.y), w: Math.abs(p.x - de.x), h: Math.abs(p.y - de.y) }); r.hidden = false; Object.assign(r.style, { left: c.x + 'px', top: c.y + 'px', width: c.w + 'px', height: c.h + 'px' }) }, () => {
    r.hidden = true
    const b = fazBloco(tipo, de.x, de.y, tipo === 'forma' ? { forma: L.forma } : {})
    if (c.w > 30 && c.h > 20) Object.assign(b, c)
    mudar(() => { tipo === 'frame' ? L.blocos.unshift(b) : L.blocos.push(b); L.ferramenta = null; escolher(b.id) }); editar(b.id)
  })
}

export function ligarGestos() {
  const lousa = q('#lousa')
  lousa.addEventListener('pointerdown', (e) => {
    if (e.target.closest('textarea')) return
    if (L.apresentando) return
    e.preventDefault(); document.activeElement?.blur?.()
    if (L.editando) { fecharEdicao() }
    L.cadeia = false; L.menu = null; q('#colar').hidden = true
    if (e.button === 1 || e.button === 2) return panorama(e)
    if (L.ferramenta) return desenharNovo(e)
    const bola = e.target.closest('.bolinha'); const alca = e.target.closest('.alca'); const el = e.target.closest('.bloco')
    if (e.target.closest('[data-ramo]')) return recolher(el.dataset.id)
    if (bola) return puxarSeta(e, el.dataset.id, bola.dataset.lado)
    if (alca) return redimensionar(e, bloco(el.dataset.id), alca.dataset.alca)
    const s = e.target.closest('[data-seta]')
    if (s) { L.sel = new Set(); L.seta = s.dataset.seta; return desenhar() }
    if (el) {
      const b = bloco(el.dataset.id)
      if (L.pincel) return mudar(() => { if (!b.travado) Object.assign(b, L.estilo) })
      if (b.grupo !== L.noGrupo) L.noGrupo = null
      const jaEra = L.sel.has(b.id)
      if (e.ctrlKey || e.shiftKey) comGrupo(b).forEach((i) => (jaEra ? L.sel.delete(i) : L.sel.add(i)))
      else if (!jaEra) escolher(...comGrupo(b))
      L.seta = null; desenhar()
      return moverBlocos(e, b, jaEra)
    }
    L.pincel = false; L.noGrupo = null
    if (!e.ctrlKey && !e.shiftKey) escolher()
    desenhar()
    return L.modo === 'mover' ? panorama(e) : laco(e)
  })
  lousa.addEventListener('contextmenu', (e) => e.preventDefault())
  lousa.addEventListener('wheel', (e) => {
    e.preventDefault(); if (L.apresentando) return
    const r = lousa.getBoundingClientRect(); const [mx, my] = [e.clientX - r.left, e.clientY - r.top]; const { x, y, z } = L.vista
    const nz = Math.min(3, Math.max(0.12, z * Math.exp(-e.deltaY * 0.0014)))
    L.vista = { z: nz, x: mx - ((mx - x) * nz) / z, y: my - ((my - y) * nz) / z }; desenharVista()
  }, { passive: false })
  // o "+" que aparece no meio da seta com o mouse em cima
  lousa.addEventListener('pointermove', (e) => {
    if (L.arrastando || L.ferramenta || e.buttons) { mais.hidden = true; return }
    if (e.target.closest('#mais-na-seta')) return
    const s = e.target.closest('[data-seta]')
    if (!s) { const c = mais.getBoundingClientRect(); if (!mais.hidden && Math.hypot(e.clientX - c.x - c.width / 2, e.clientY - c.y - c.height / 2) > 40) mais.hidden = true; return }
    const alvo = seta(s.dataset.seta); const { meio } = caminhoSeta(alvo)
    mais.hidden = false; mais.dataset.de = alvo.id; mais.style.left = meio.x + 'px'; mais.style.top = meio.y + (alvo.rotulo ? 24 : 0) + 'px'
  })
  mais.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); mais.hidden = true; inserirNaSeta(mais.dataset.de) })
}
