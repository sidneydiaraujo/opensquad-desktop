// Tudo o que uma tecla, um botao ou a demonstracao pode fazer. Cada acao guarda um passo do Ctrl+Z.
import { dobraDoPonto } from '../../../../src/renderer/src/lousa/blocos/caminho'
import { L, bate, bloco, caixaDe, dentro, escolhidos, fazBloco, fazSeta, filhosDe, guardar, ocultos, paiDe, seta } from './estado.js'
import { lerLista } from './lista.js'
import { organizar } from './organizar.js'
import { animar, avisar, desenhar, editar } from './tela.js'

export const escolher = (...ids) => { L.sel = new Set(ids); L.seta = null; L.menu = null }
const livres = () => escolhidos().filter((b) => !b.travado)
const centro = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })
export const mudar = (fn) => { guardar(); fn(); desenhar() }
export const pintar = (campos) => mudar(() => livres().forEach((b) => Object.assign(b, campos)))

// ---- 1. organizar ----
export function doEsquema(id) {
  const ids = new Set([id]); const fila = [id]
  for (const i of fila) for (const s of L.setas) { const v = s.de === i ? s.para : s.para === i ? s.de : null; if (v && !ids.has(v)) { ids.add(v); fila.push(v) } }
  return ids
}
export function organizarEsquema(direcao = L.direcao, { fixo = null, semPasso = false } = {}) {
  L.direcao = direcao; L.menu = null
  const esc = escolhidos()
  const emFrame = esc.length === 1 && esc[0].tipo === 'frame' ? L.blocos.filter((b) => b !== esc[0] && dentro(esc[0], b)) : null
  const fora = ocultos()
  const base = fixo ? [...doEsquema(fixo)].map(bloco) : (emFrame ?? (esc.length > 1 ? esc : esc.length ? [...doEsquema(esc[0].id)].map(bloco) : L.blocos))
  const alvo = base.filter((b) => b.tipo !== 'frame' && !b.travado && !fora.has(b.id))
  if (alvo.length < 2) return avisar('Escolha pelo menos dois blocos ligados.')
  const ids = new Set(alvo.map((b) => b.id))
  const setas = L.setas.filter((s) => ids.has(s.de) && ids.has(s.para))
  const temRotulo = setas.some((s) => s.rotulo)
  const { lugar, passa } = organizar(alvo.map(({ id, w, h }) => ({ id, w, h })), setas, { direcao, vaoCamada: temRotulo ? 120 : 80, vao: 28 })
  if (!semPasso) guardar()
  const antes = caixaDe(alvo)
  const ancora = fixo && lugar.has(fixo) ? { x: bloco(fixo).x - lugar.get(fixo).x, y: bloco(fixo).y - lugar.get(fixo).y } : antes
  const destino = new Map([...lugar].map(([id, p]) => [id, { x: p.x + ancora.x, y: p.y + ancora.y }]))
  const em = (id) => ({ ...bloco(id), ...destino.get(id) })
  for (const s of setas) {
    // a seta sai e chega no sentido do fluxo; mexer num dos blocos com o mouse solta os lados
    const [ca, cb] = [centro(em(s.de)), centro(em(s.para))]
    const lados = direcao === 'baixo' ? ['baixo', 'cima'] : ['direita', 'esquerda']
    if (direcao === 'baixo' ? cb.y < ca.y : cb.x < ca.x) lados.reverse()
    ;[s.ladoDe, s.ladoPara] = lados
    const volta = setas.some((o) => o.de === s.para && o.para === s.de)
    const p = passa.get(s.id)
    s.dobra = volta ? { ao: 0.5, fora: 34 } : p ? dobraDoPonto(ca, cb, { x: p.x + ancora.x, y: p.y + ancora.y }, 14) : null
  }
  const moldura = L.blocos.filter((f) => f.tipo === 'frame' && alvo.every((b) => dentro(f, b))).sort((a, b) => a.w * a.h - b.w * b.h)[0]
  if (moldura) { const c = caixaDe(alvo.map((b) => em(b.id))); moldura.w = Math.max(moldura.w, c.x + c.w + 40 - moldura.x); moldura.h = Math.max(moldura.h, c.y + c.h + 40 - moldura.y) }
  return animar(destino)
}

// ---- 2. continuar pelo teclado ----
function lugarLivre(b) {
  const pilha = L.blocos.filter((o) => o !== b && o.tipo !== 'frame')
  for (let i = 0; i < 200 && pilha.some((o) => bate(b, o, 10)); i++) L.direcao === 'baixo' ? (b.x += 20) : (b.y += 20)
}
function nascer(base, de, x, y) {
  const n = { ...fazBloco(base.tipo === 'texto' ? 'forma' : base.tipo, x, y), ...Object.fromEntries(['cor', 'borda', 'forma', 'letra', 'vazada', 'w', 'h'].map((k) => [k, base[k]])) }
  guardar(); lugarLivre(n); L.blocos.push(n)
  if (de) L.setas.push(fazSeta(de, n.id))
  escolher(n.id); L.cadeia = true
  if (L.manter) { let r = n.id; for (let i = 0; i < 99 && paiDe(r); i++) r = paiDe(r); organizarEsquema(L.direcao === 'mapa' ? 'mapa' : L.direcao, { fixo: r, semPasso: true }) }
  editar(n.id)
  return n
}
export function filho(id) {
  const p = bloco(id); if (!p || p.tipo === 'frame') return
  p.recolhido = false
  const irmaos = filhosDe(id).map(bloco)
  const u = irmaos.length ? caixaDe(irmaos) : null
  return L.direcao === 'baixo' ? nascer(p, id, u ? u.x + u.w + 28 : p.x, p.y + p.h + 80) : nascer(p, id, p.x + p.w + 80, u ? u.y + u.h + 28 : p.y)
}
export function irmao(id) {
  const b = bloco(id); const pai = paiDe(id)
  if (!pai) return editar(id)
  return L.direcao === 'baixo' ? nascer(b, pai, b.x + b.w + 28, b.y) : nascer(b, pai, b.x, b.y + b.h + 28)
}
export function vizinho(tecla) {
  const b = escolhidos()[0]; if (!b) return
  const [dx, dy] = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[tecla]
  const c = centro(b); const fora = ocultos()
  const m = L.blocos.filter((o) => o !== b && o.tipo !== 'frame' && !fora.has(o.id)).map((o) => { const p = centro(o); const ao = (p.x - c.x) * dx + (p.y - c.y) * dy; const lado = Math.abs((p.x - c.x) * dy + (p.y - c.y) * dx); return { o, ao, d: ao + lado * 2 } }).filter((k) => k.ao > 10).sort((x, y) => x.d - y.d)[0]
  if (m) { escolher(m.o.id); desenhar() }
}

// ---- 4. agrupar e travar ----
export function agrupar() { const b = livres(); if (b.length < 2) return avisar('Escolha dois blocos ou mais para agrupar.'); const g = 'g' + b[0].id + Date.now(); mudar(() => b.forEach((x) => (x.grupo = g))); avisar(`${b.length} blocos agrupados. Dois cliques entram no grupo.`) }
export const soltarGrupo = () => mudar(() => livres().forEach((b) => (b.grupo = null)))
export function travar() { const b = escolhidos(); if (!b.length) return; const v = !b.every((x) => x.travado); mudar(() => b.forEach((x) => (x.travado = v))); avisar(v ? 'Travado: não move, não apaga e fica fora do laço.' : 'Destravado.') }

// ---- 6 e 7. setas ----
export function ligar(de, para, { mesmo = false } = {}) {
  if (!de || !para || de === para) return null
  const igual = L.setas.find((s) => s.de === de && s.para === para)
  const contraria = L.setas.find((s) => s.de === para && s.para === de)
  if (!mesmo && (igual || contraria)) {
    L.seta = (igual ?? contraria).id; L.sel = new Set(); desenhar()
    const criar = { nome: 'Criar mesmo assim', fazer: () => ligar(de, para, { mesmo: true }) }
    if (igual) avisar('Estes dois blocos já têm uma seta igual.', [criar])
    else avisar('Já existe uma seta no sentido contrário.', [{ nome: 'Virar seta dupla', fazer: () => mudar(() => { contraria.ini = contraria.fim }) }, criar])
    return null
  }
  const s = fazSeta(de, para, igual || contraria ? { dobra: { ao: 0.5, fora: 40 } } : {})
  guardar(); L.setas.push(s); L.seta = s.id; L.sel = new Set(); desenhar()
  return s
}
export const mudarSeta = (campos) => mudar(() => Object.assign(seta(L.seta), campos))
export const inverterSeta = () => mudar(() => { const s = seta(L.seta);[s.ini, s.fim] = [s.fim, s.ini] })

// ---- 11. bloco no meio da seta ----
export function inserirNaSeta(id, texto = '') {
  const s = seta(id); const [a, b] = [bloco(s.de), bloco(s.para)]
  guardar()
  const n = { ...fazBloco('forma', 0, 0), cor: a.tipo === 'forma' ? a.cor : 'azul', borda: a.tipo === 'forma' ? a.borda : 'azul', texto }
  const [ca, cb] = [centro(a), centro(b)]
  const deitado = Math.abs(cb.x - ca.x) >= Math.abs(cb.y - ca.y)
  const [pos, tam] = deitado ? ['x', 'w'] : ['y', 'h']
  const outro = deitado ? 'y' : 'x'; const lado = deitado ? 'h' : 'w'
  const frente = b[pos] > a[pos]
  const vao = frente ? b[pos] - (a[pos] + a[tam]) : a[pos] - (b[pos] + b[tam])
  const falta = Math.max(0, n[tam] + 130 - vao)
  // quem vem depois anda junto, para o bloco novo caber; nada do que esta antes se mexe
  const depois = new Set([b.id]); const fila = [b.id]
  for (const i of fila) for (const f of filhosDe(i)) if (!depois.has(f) && f !== a.id) { depois.add(f); fila.push(f) }
  const destino = new Map()
  if (falta) for (const i of depois) { const o = bloco(i); if (!o.travado) destino.set(i, { x: o.x, y: o.y, [pos]: o[pos] + (frente ? falta : -falta) }) }
  const inicio = frente ? a[pos] + a[tam] : b[pos] + b[tam] - falta
  n[pos] = inicio + (vao + falta - n[tam]) / 2
  n[outro] = (ca[outro] + cb[outro]) / 2 - n[lado] / 2
  L.blocos.push(n)
  L.setas = L.setas.filter((x) => x !== s)
  L.setas.push({ ...s, id: s.id, para: n.id, fim: 'seta', dobra: null, ladoDe: null, ladoPara: null }, fazSeta(n.id, b.id, { estilo: s.estilo, traco: s.traco, cor: s.cor, fim: s.fim }))
  escolher(n.id); animar(destino)
  if (!texto) editar(n.id)
}

// ---- 9. colar lista ----
export function colarLista(texto, como, em) {
  const itens = lerLista(texto); if (!itens.length) return
  guardar()
  if (como === 'um') { const b = fazBloco('texto', em.x, em.y, { texto, h: itens.length * 24 + 16, w: 360 }); L.blocos.push(b); escolher(b.id); return desenhar() }
  const ligado = como === 'esquema'
  const colunas = Math.ceil(Math.sqrt(itens.length * 1.6))
  const cores = ['amarelo', 'azul', 'verde', 'rosa', 'laranja', 'roxo']
  const novos = itens.map((it, i) => ligado
    ? fazBloco('forma', em.x, em.y, { texto: it.texto, h: 56, caber: true, w: 190 })
    : fazBloco('sticky', em.x + (i % colunas) * 200, em.y + Math.floor(i / colunas) * 150, { texto: it.texto, caber: true }))
  if (ligado) {
    const nivel = itens.map(() => 0); itens.forEach((it, i) => { if (it.pai !== null) nivel[i] = nivel[it.pai] + 1 })
    novos.forEach((b, i) => { b.cor = b.borda = cores[(nivel[i] + 1) % 6]; if (nivel[i] === 0) { b.negrito = true; b.letra = 18 } })
    L.setas.push(...itens.flatMap((it, i) => (it.pai === null ? [] : [fazSeta(novos[it.pai].id, novos[i].id)])))
  }
  L.blocos.push(...novos); escolher(...novos.map((b) => b.id))
  if (ligado) return organizarEsquema('direita', { semPasso: true })
  desenhar()
}

// ---- 10, 13, 16, 17 e o de sempre ----
export const virar = (tipo, forma) => mudar(() => livres().filter((b) => b.tipo !== 'frame').forEach((b) => {
  const era = b.tipo
  b.tipo = tipo; if (forma) b.forma = forma
  if (era !== tipo) { if (tipo === 'forma') { b.borda = b.cor; b.letra = 15 } if (tipo === 'sticky') b.letra = 22 }
}))
export function recolher(id) { const b = bloco(id); if (!filhosDe(id).length) return avisar('Este bloco não tem nada ligado depois dele.'); mudar(() => (b.recolhido = !b.recolhido)) }
export const etiquetar = (nome) => mudar(() => { const b = livres(); const todos = b.every((x) => x.etiquetas.includes(nome)); b.forEach((x) => (x.etiquetas = todos ? x.etiquetas.filter((e) => e !== nome) : [...new Set([...x.etiquetas, nome])].slice(0, 4))) })
const ESTILO = ['cor', 'borda', 'letra', 'negrito', 'vazada', 'caber']
export function copiarEstilo(pincel = false) { const b = escolhidos()[0]; if (!b) return avisar('Escolha o bloco de onde copiar o visual.'); L.estilo = Object.fromEntries(ESTILO.map((k) => [k, b[k]])); L.pincel = pincel; L.menu = null; desenhar(); avisar(pincel ? 'Clique nos blocos que vão receber este visual. Esc termina.' : 'Visual copiado. Escolha outros e use Ctrl+Alt+V.') }
export const colarEstilo = () => (L.estilo ? pintar({ ...L.estilo }) : avisar('Copie um visual antes, com Ctrl+Alt+C.'))
export function apagar() {
  if (L.seta) return mudar(() => { L.setas = L.setas.filter((s) => s.id !== L.seta); L.seta = null })
  const ids = new Set(livres().map((b) => b.id)); if (!ids.size) return
  mudar(() => { L.blocos = L.blocos.filter((b) => !ids.has(b.id)); L.setas = L.setas.filter((s) => !ids.has(s.de) && !ids.has(s.para)); escolher() })
}
export function duplicar() {
  const de = escolhidos(); if (!de.length) return
  const troca = new Map(); const grupos = new Map()
  mudar(() => {
    for (const b of de) { const n = { ...structuredClone(b), id: fazBloco('sticky', 0, 0).id, x: b.x + 24, y: b.y + 24, travado: false }; if (b.grupo) { if (!grupos.has(b.grupo)) grupos.set(b.grupo, b.grupo + n.id); n.grupo = grupos.get(b.grupo) } troca.set(b.id, n.id); L.blocos.push(n) }
    for (const s of [...L.setas]) if (troca.has(s.de) && troca.has(s.para)) L.setas.push({ ...s, id: fazSeta('', '').id, de: troca.get(s.de), para: troca.get(s.para) })
    escolher(...troca.values())
  })
}
export const clonar = (id, lado) => { const b = bloco(id); const d = { direita: [b.w + 80, 0], esquerda: [-b.w - 80, 0], baixo: [0, b.h + 80], cima: [0, -b.h - 80] }[lado]; guardar(); const n = { ...structuredClone(b), id: fazBloco('sticky', 0, 0).id, x: b.x + d[0], y: b.y + d[1], texto: '', etiquetas: [], recolhido: false }; L.blocos.push(n); L.setas.push(fazSeta(id, n.id)); escolher(n.id); desenhar(); editar(n.id) }
export function alinhar(como) {
  const b = livres(); if (b.length < 2) return avisar('Escolha dois blocos ou mais.')
  const c = caixaDe(b); const destino = new Map()
  const conta = { esquerda: (o) => ({ x: c.x }), centro: (o) => ({ x: c.x + (c.w - o.w) / 2 }), direita: (o) => ({ x: c.x + c.w - o.w }), cima: () => ({ y: c.y }), meio: (o) => ({ y: c.y + (c.h - o.h) / 2 }), baixo: (o) => ({ y: c.y + c.h - o.h }) }[como]
  b.forEach((o) => destino.set(o.id, { x: o.x, y: o.y, ...conta(o) }))
  guardar(); L.menu = null; animar(destino)
}
