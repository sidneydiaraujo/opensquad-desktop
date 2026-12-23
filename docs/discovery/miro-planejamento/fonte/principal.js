import { CORES } from '../../../../src/shared/blocos'
import * as A from './acoes.js'
import { desenharBarras } from './barra.js'
import { abrirCena } from './cenas.js'
import { L, bloco, desfazer, escolhidos, ocultos, refazer, seta } from './estado.js'
import { abrirBusca, abrirCampoLista, andarBusca, apresentar, exportar, fecharBusca, perguntarLista, procurar, sairDoPalco, slide } from './extras.js'
import { ligarGestos } from './gestos.js'
import { icone, iconeForma } from './icones.js'
import { montarRoteiro } from './roteiro.js'
import { avisar, desenhar, editar, enquadrar, fecharEdicao, irPara, q } from './tela.js'
import { FORMAS } from '../../../../src/shared/blocos'

const TAMANHOS = [10, 12, 14, 15, 16, 18, 22, 24, 28, 32, 40, 48, 64, 80, 96]
const letra = (d) => A.mudar(() => escolhidos().filter((b) => !b.travado).forEach((b) => { b.caber = false; const l = d > 0 ? TAMANHOS.find((t) => t > b.letra) : TAMANHOS.findLast((t) => t < b.letra); if (l) b.letra = l }))
const alternar = (campo) => { const v = !escolhidos().every((b) => b[campo]); A.pintar({ [campo]: v }) }
const ACOES = {
  cor: (c) => { L.menu = null; A.pintar({ cor: c }) }, borda: (c) => { L.menu = null; A.pintar({ borda: c }) }, vazada: () => alternar('vazada'),
  virar: (t, f) => { L.menu = null; A.virar(t, f) }, menor: () => letra(-1), maior: () => letra(1), negrito: () => alternar('negrito'), caber: () => alternar('caber'),
  org: async (d) => { await A.organizarEsquema(d); enquadrar() }, manter: () => { L.manter = !L.manter; if (L.manter) A.organizarEsquema(L.direcao); else desenharBarras() }, al: (c) => A.alinhar(c),
  et: (e) => A.etiquetar(e), imagem: exportar, apresentar, duplicar: A.duplicar, apagar: A.apagar, agrupar: () => { L.menu = null; A.agrupar() }, soltar: () => { L.menu = null; A.soltarGrupo() },
  travar: () => { L.menu = null; A.travar() }, pincel: () => A.copiarEstilo(true), 'copiar-estilo': () => A.copiarEstilo(), 'colar-estilo': () => { L.menu = null; A.colarEstilo() }, recolher: () => { L.menu = null; A.recolher(escolhidos()[0].id) },
  s: (campo, v) => A.mudarSeta({ [campo]: v }), inverter: A.inverterSeta, inserir: () => A.inserirNaSeta(L.seta),
}
for (const id of ['#barra', '#menu-seta']) {
  q(id).addEventListener('click', (e) => {
    const m = e.target.closest('[data-menu]'); if (m) { L.menu = L.menu === m.dataset.menu ? null : m.dataset.menu; return desenharBarras() }
    const a = e.target.closest('[data-a]'); if (a) { const [n, ...r] = a.dataset.a.split(':'); ACOES[n](...r) }
  })
}
q('#menu-seta').addEventListener('change', (e) => { if (e.target.matches('input')) A.mudarSeta({ rotulo: e.target.value.trim() }) })
q('#menu-seta').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { e.target.blur(); desenhar() } })

// ---- barra da esquerda ----
const FERR = [['selecionar', 'seta', 'Selecionar (V)'], ['mover', 'mao', 'Mão (V)'], null, ['sticky', 'nota', 'Sticky (N)', 1], ['texto', 'texto', 'Texto (T)', 1], ['forma', 'formas', 'Forma (S)', 1], ['seta', 'seta-solta', 'Seta (L)', 1], ['frame', 'frame', 'Frame (F)', 1], ['lista', 'lista', 'Colar uma lista', 1], null, ['desfazer', 'desfaz', 'Desfazer (Ctrl+Z)'], ['refazer', 'refaz', 'Refazer (Ctrl+Y)'], null, ['busca', 'busca', 'Procurar na lousa (Ctrl+F)', 1], ['ajuda', 'teclado', 'Atalhos (?)', 1]]
let escolheForma = false
function ferramentas() {
  const ativa = L.ferramenta ?? L.modo
  q('#ferramentas').innerHTML = FERR.map((f) => (f ? `<button type="button" class="barra-ferramentas-botao${f[0] === ativa ? ' ativa' : ''}${f[3] ? ' com-novo' : ''}" data-f="${f[0]}" data-dica="${f[2]}" aria-label="${f[2]}">${icone(f[1])}</button>` : '<span class="barra-ferramentas-traco"></span>')).join('') +
    (escolheForma ? `<div class="escolha-forma">${FORMAS.map((f) => `<button type="button" class="escolha-forma-item${f === L.forma ? ' atual' : ''}" data-forma="${f}" aria-label="${f}">${iconeForma(f, 26)}</button>`).join('')}</div>` : '')
}
function armar(f) {
  if (f === 'selecionar' || f === 'mover') { L.modo = f; L.ferramenta = null } else if (f === 'desfazer') { if (!desfazer()) avisar('Nada para desfazer.') } else if (f === 'refazer') refazer(); else if (f === 'lista') return abrirCampoLista(); else if (f === 'busca') return abrirBusca(); else if (f === 'ajuda') return q('#atalhos').showModal(); else L.ferramenta = L.ferramenta === f ? null : f
  escolheForma = L.ferramenta === 'forma'; desenhar(); ferramentas()
}
q('#ferramentas').addEventListener('click', (e) => { const f = e.target.closest('[data-f]'); if (f) armar(f.dataset.f); const g = e.target.closest('[data-forma]'); if (g) { L.forma = g.dataset.forma; escolheForma = false; ferramentas() } })
q('#lousa').addEventListener('pointerup', () => setTimeout(() => { escolheForma = false; ferramentas() }, 0))
q('#zoom').addEventListener('click', (e) => { const z = e.target.closest('[data-z]')?.dataset.z; if (z === 'tudo') enquadrar(); else if (z) { const r = q('#lousa'); const f = Number(z); const [cx, cy] = [r.clientWidth / 2, r.clientHeight / 2]; const nz = Math.min(3, Math.max(0.12, L.vista.z * f)); irPara({ z: nz, x: cx - ((cx - L.vista.x) * nz) / L.vista.z, y: cy - ((cy - L.vista.y) * nz) / L.vista.z }, 160) } })

// ---- teclado ----
const UMA = { v: () => armar(L.modo === 'mover' ? 'selecionar' : 'mover'), n: () => armar('sticky'), t: () => armar('texto'), s: () => armar('forma'), l: () => armar('seta'), f: () => armar('frame'), '?': () => q('#atalhos').showModal() }
function tecla(e) {
  if (document.querySelector('dialog[open]')) return
  const k = e.key.toLowerCase(); const ctrl = e.ctrlKey || e.metaKey; const campo = e.target.closest?.('input, textarea'); const um = L.sel.size === 1 ? [...L.sel][0] : null
  const fim = (fn) => { e.preventDefault(); fn() }
  if (L.apresentando) { if (['ArrowRight', ' ', 'PageDown', 'Enter'].includes(e.key)) return fim(() => slide(1)); if (['ArrowLeft', 'PageUp'].includes(e.key)) return fim(() => slide(-1)); if (e.key === 'Escape') return fim(sairDoPalco); return }
  if (ctrl && !e.altKey && k === 'f') return fim(() => abrirBusca())
  if (e.target.closest?.('#busca')) { if (e.key === 'Escape') return fim(fecharBusca); if (e.key === 'Enter') return fim(() => andarBusca(e.shiftKey ? -1 : 1)); return }
  if (campo && L.editando) {
    const id = L.editando
    if (e.key === 'Escape') return fim(() => { fecharEdicao(); L.cadeia = false; desenhar() })
    if (e.key === 'Tab') return fim(() => { fecharEdicao(); if (!e.shiftKey) A.filho(id) })
    if (e.key === 'Enter' && !e.shiftKey && (L.cadeia || bloco(id).tipo === 'frame')) return fim(() => { fecharEdicao(); if (bloco(id).tipo === 'frame') desenhar(); else A.irmao(id) })
    if (ctrl && k === 'b') return fim(() => { const b = bloco(id); b.negrito = !b.negrito; e.target.style.fontWeight = b.negrito ? 700 : 400 })
    return
  }
  if (campo) return
  if (ctrl && e.altKey) { if (k === 'c') return fim(() => A.copiarEstilo()); if (k === 'v') return fim(A.colarEstilo); return }
  if (ctrl) {
    const c = e.shiftKey ? { z: refazer, g: A.soltarGrupo, l: A.travar } : { z: desfazer, y: refazer, d: A.duplicar, g: A.agrupar, b: () => ACOES.negrito(), a: () => { const o = ocultos(); A.escolher(...L.blocos.filter((b) => !b.travado && !o.has(b.id)).map((b) => b.id)) }, c: () => { L.area = new Set(L.sel); navigator.clipboard?.writeText(escolhidos().map((b) => b.texto).join('\n')).catch(() => {}) } }
    if (c[k]) return fim(() => { c[k](); if (k !== 'g' && k !== 'l') desenhar() })
    if (e.key.startsWith('Arrow')) return fim(() => A.vizinho(e.key))
    return
  }
  if (e.altKey) { if (k === '1') fim(() => enquadrar()); return }
  if (e.target.closest?.('#roteiro, #ferramentas, #barra') && ['Tab', 'Enter', ' '].includes(e.key)) return
  if (e.key === 'Escape') return fim(() => { L.pincel = false; L.ferramenta = null; L.menu = null; q('#colar').hidden = true; A.escolher(); desenhar(); ferramentas() })
  if (e.key === 'Delete' || e.key === 'Backspace') return fim(A.apagar)
  if (um && e.key === 'Tab') return fim(() => A.filho(um))
  if (um && e.key === 'Enter') return fim(() => A.irmao(um))
  if (L.sel.size && e.key.startsWith('Arrow')) return fim(() => { const p = e.shiftKey ? 10 : 2; const d = { ArrowRight: [p, 0], ArrowLeft: [-p, 0], ArrowDown: [0, p], ArrowUp: [0, -p] }[e.key]; A.mudar(() => escolhidos().filter((b) => !b.travado).forEach((b) => { b.x += d[0]; b.y += d[1] })) })
  if (L.menu === 'cor' && /^\d$/.test(e.key)) return fim(() => ACOES.cor(CORES[(Number(e.key) + 9) % 10]))
  if (UMA[k]) return fim(UMA[k])
}
addEventListener('keydown', tecla)
addEventListener('paste', (e) => {
  if (e.target.closest?.('input, textarea')) return
  const t = e.clipboardData.getData('text/plain'); if (!t.trim()) return
  e.preventDefault()
  const area = L.area && L.blocos.filter((b) => L.area.has(b.id))
  if (area?.length && area.map((b) => b.texto).join('\n').trim() === t.replace(/\r/g, '').trim()) { A.escolher(...L.area); return A.duplicar() }
  if (t.trim().includes('\n') || /\t/.test(t.trim())) perguntarLista(t); else A.colarLista(t, 'stickies', { x: 0, y: 0 })
})
q('#lista form').addEventListener('submit', () => { const t = q('#lista textarea').value; if (t.trim()) perguntarLista(t) })
q('#busca input').addEventListener('input', procurar)
q('#busca').addEventListener('click', (e) => { const d = e.target.closest('[data-anda]'); if (d) andarBusca(Number(d.dataset.anda)); if (e.target.closest('[data-fecha]')) fecharBusca() })
q('#palco').addEventListener('click', (e) => { const s = e.target.closest('[data-slide]'); if (s) slide(Number(s.dataset.slide)); if (e.target.closest('[data-sair]')) sairDoPalco() })
q('#tema').addEventListener('click', () => { const h = document.documentElement; h.dataset.tema = h.dataset.tema === 'escuro' ? 'claro' : 'escuro'; desenhar() })
q('#esconder').addEventListener('click', () => { document.body.classList.toggle('sem-roteiro'); enquadrar() })
document.querySelectorAll('[data-i]').forEach((x) => x.insertAdjacentHTML('afterbegin', icone(x.dataset.i)))
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-fechar]')) d.close() }))
ligarGestos(); ferramentas(); montarRoteiro(abrirCena); abrirCena(1)
document.fonts.ready.then(desenhar)
window.PROTO = { L, A, abrirCena, seta, editar }
