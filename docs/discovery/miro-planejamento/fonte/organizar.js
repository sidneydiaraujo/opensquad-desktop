// "Organizar o esquema": recebe caixas e setas, devolve onde cada caixa fica. Puro, sem biblioteca (Sugiyama simples):
// 1. separa os grupos ligados; 2. camadas pelo caminho mais longo (setas que voltam nao contam); 3. ordem dentro da
// camada pela media dos vizinhos; 4. posicao que centra pai e filhos sem encostar um bloco no outro.
const media = (v) => v.reduce((a, b) => a + b, 0) / v.length

function gruposLigados(nos, arestas) {
  const viz = new Map(nos.map((n) => [n.id, []]))
  for (const a of arestas) { viz.get(a.de).push(a.para); viz.get(a.para).push(a.de) }
  const vistos = new Set()
  const grupos = []
  for (const n of nos) {
    if (vistos.has(n.id)) continue
    const fila = [n.id]
    vistos.add(n.id)
    for (let i = 0; i < fila.length; i++) for (const v of viz.get(fila[i])) if (!vistos.has(v)) { vistos.add(v); fila.push(v) }
    const ids = new Set(fila)
    grupos.push(nos.filter((x) => ids.has(x.id)))
  }
  return grupos
}

/** Vira as setas que fecham ciclo, para o esquema ter comeco e fim. */
function semCiclo(nos, arestas) {
  const sai = new Map(nos.map((n) => [n.id, []]))
  const entra = new Map(nos.map((n) => [n.id, 0]))
  arestas.forEach((a) => { sai.get(a.de).push(a); entra.set(a.para, entra.get(a.para) + 1) })
  const estado = new Map()
  const viradas = new Set()
  const visitar = (id) => {
    estado.set(id, 1)
    for (const a of sai.get(id)) {
      if (estado.get(a.para) === 1) viradas.add(a)
      else if (!estado.has(a.para)) visitar(a.para)
    }
    estado.set(id, 2)
  }
  const ordem = [...nos].sort((a, b) => (entra.get(a.id) > 0) - (entra.get(b.id) > 0))
  for (const n of ordem) if (!estado.has(n.id)) visitar(n.id)
  return arestas.map((a) => (viradas.has(a) ? { de: a.para, para: a.de, id: a.id } : { de: a.de, para: a.para, id: a.id }))
}

function nivelDeCada(nos, arestas) {
  const nivel = new Map(nos.map((n) => [n.id, 0]))
  const falta = new Map(nos.map((n) => [n.id, 0]))
  arestas.forEach((a) => falta.set(a.para, falta.get(a.para) + 1))
  const fila = nos.filter((n) => falta.get(n.id) === 0).map((n) => n.id)
  for (let i = 0; i < fila.length; i++) {
    for (const a of arestas) {
      if (a.de !== fila[i]) continue
      nivel.set(a.para, Math.max(nivel.get(a.para), nivel.get(a.de) + 1))
      falta.set(a.para, falta.get(a.para) - 1)
      if (falta.get(a.para) === 0) fila.push(a.para)
    }
  }
  // quem so tem saida encosta no filho mais proximo, em vez de ficar longe no comeco
  for (const n of nos) {
    if (arestas.some((a) => a.para === n.id)) continue
    const filhos = arestas.filter((a) => a.de === n.id).map((a) => nivel.get(a.para))
    if (filhos.length) nivel.set(n.id, Math.min(...filhos) - 1)
  }
  return nivel
}

/** Centros mais perto do desejado, na ordem dada e com a distancia minima (regressao isotonica). */
function encaixar(itens, desejo, vao) {
  let soma = 0
  const desloc = itens.map((it, i) => (soma += i === 0 ? 0 : (itens[i - 1].b + it.b) / 2 + (it.falso && itens[i - 1].falso ? 12 : vao)))
  const blocos = []
  itens.forEach((_, i) => {
    let b = { v: desejo[i] - desloc[i], n: 1 }
    while (blocos.length && blocos[blocos.length - 1].v > b.v) {
      const a = blocos.pop()
      b = { v: (a.v * a.n + b.v * b.n) / (a.n + b.n), n: a.n + b.n }
    }
    blocos.push(b)
  })
  const saida = blocos.flatMap((b) => Array(b.n).fill(b.v))
  return saida.map((v, i) => v + desloc[i])
}

/** Um grupo ligado. `a` = medida ao longo do fluxo, `b` = medida atravessada. */
function emCamadas(nos, arestasCruas, vaoCamada, vao) {
  const arestas = semCiclo(nos, arestasCruas)
  const nivel = nivelDeCada(nos, arestas)
  const total = Math.max(...nivel.values()) + 1
  const camadas = Array.from({ length: total }, () => [])
  for (const n of nos) camadas[nivel.get(n.id)].push({ ...n, cima: [], baixo: [], c: 0 })
  const mapa = new Map(camadas.flat().map((n) => [n.id, n]))
  const passagens = new Map() // seta comprida -> as passagens por onde ela cruza as camadas do meio
  for (const e of arestas) {
    let antes = mapa.get(e.de)
    for (let k = nivel.get(e.de) + 1; k < nivel.get(e.para); k++) {
      const p = { id: `${e.id}#${k}`, a: 1, b: 26, falso: true, cima: [], baixo: [], c: 0, k }
      camadas[k].push(p)
      passagens.set(e.id, [...(passagens.get(e.id) ?? []), p])
      antes.baixo.push(p); p.cima.push(antes)
      antes = p
    }
    const fim = mapa.get(e.para)
    antes.baixo.push(fim); fim.cima.push(antes)
  }
  const numerar = () => camadas.forEach((c) => c.forEach((n, i) => (n.i = i)))
  numerar()
  const cruzamentos = () => camadas.reduce((s, c) => {
    const l = c.flatMap((n) => n.baixo.map((m) => [n.i, m.i]))
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if ((l[i][0] - l[j][0]) * (l[i][1] - l[j][1]) < 0) s++
    return s
  }, 0)
  let melhor = { n: cruzamentos(), o: camadas.map((c) => [...c]) }
  for (let v = 0; v < 12 && melhor.n > 0; v++) {
    const desce = v % 2 === 0
    for (const c of desce ? camadas : [...camadas].reverse()) {
      const peso = new Map(c.map((n) => { const w = desce ? n.cima : n.baixo; return [n, w.length ? media(w.map((x) => x.i)) : n.i] }))
      c.sort((x, y) => peso.get(x) - peso.get(y) || x.i - y.i)
      c.forEach((n, i) => (n.i = i))
    }
    const n = cruzamentos()
    if (n < melhor.n) melhor = { n, o: camadas.map((c) => [...c]) }
  }
  camadas.forEach((c, k) => c.splice(0, c.length, ...melhor.o[k]))
  numerar()
  const posicionar = (c, desejo) => encaixar(c, desejo, vao).forEach((v, i) => (c[i].c = v))
  camadas.forEach((c) => posicionar(c, c.map(() => 0)))
  for (let v = 0; v < 24; v++) {
    const desce = v % 2 === 0
    for (const c of desce ? camadas : [...camadas].reverse()) {
      posicionar(c, c.map((n) => { const w = desce ? n.cima : n.baixo; return w.length ? media(w.map((x) => x.c)) : n.c }))
    }
  }
  let ao = 0
  const inicio = camadas.map((c) => { const t = Math.max(...c.map((n) => n.a)); const aqui = { ao, t }; ao += t + vaoCamada; return aqui })
  const lugar = new Map()
  camadas.forEach((c, k) => c.forEach((n) => { if (!n.falso) lugar.set(n.id, { a: inicio[k].ao + inicio[k].t / 2, b: n.c }) }))
  const passa = new Map([...passagens].map(([id, ps]) => { const p = ps[Math.floor((ps.length - 1) / 2)]; return [id, { a: inicio[p.k].ao + inicio[p.k].t / 2, b: p.c }] }))
  return { lugar, passa }
}

/** Mapa mental: a raiz no meio, metade dos ramos para cada lado. */
function dosDoisLados(nos, arestas, vaoCamada, vao) {
  const ate = (id, vistos = new Set([id])) => { for (const a of arestas) if (a.de === id && !vistos.has(a.para)) { vistos.add(a.para); ate(a.para, vistos) } return vistos }
  const raiz = nos.map((n) => ({ n, q: ate(n.id).size, e: arestas.filter((a) => a.para === n.id).length })).sort((x, y) => x.e - y.e || y.q - x.q)[0].n
  // distancia ate a raiz (sem olhar o sentido) e o ramo de cada bloco: assim a raiz fica sozinha no comeco dos dois lados
  const longe = new Map([[raiz.id, 0]])
  const ramo = new Map()
  const fila = [raiz.id]
  for (let i = 0; i < fila.length; i++) {
    for (const a of arestas) {
      const v = a.de === fila[i] ? a.para : a.para === fila[i] ? a.de : null
      if (v === null || longe.has(v)) continue
      longe.set(v, longe.get(fila[i]) + 1)
      ramo.set(v, ramo.get(fila[i]) ?? v)
      fila.push(v)
    }
  }
  const quantos = new Map()
  ramo.forEach((r) => quantos.set(r, (quantos.get(r) ?? 0) + 1))
  const lado = new Map()
  let direita = 0
  quantos.forEach((q, r) => { const k = direita + q / 2 <= ramo.size / 2 ? 0 : 1; lado.set(r, k); if (k === 0) direita += q })
  const saida = { lugar: new Map(), passa: new Map() }
  for (const k of [0, 1]) {
    const ids = new Set([raiz.id, ...[...ramo].filter(([, r]) => lado.get(r) === k).map(([id]) => id)])
    const paraFora = arestas
      .filter((a) => ids.has(a.de) && ids.has(a.para) && longe.get(a.de) !== longe.get(a.para))
      .map((a) => (longe.get(a.de) < longe.get(a.para) ? a : { id: a.id, de: a.para, para: a.de }))
    const r = emCamadas(nos.filter((n) => ids.has(n.id)), paraFora, vaoCamada, vao)
    const o = r.lugar.get(raiz.id)
    const virar = (p) => ({ a: (k === 0 ? 1 : -1) * (p.a - o.a), b: p.b - o.b })
    r.lugar.forEach((p, id) => saida.lugar.set(id, virar(p)))
    r.passa.forEach((p, id) => saida.passa.set(id, virar(p)))
  }
  return saida
}

/**
 * nos: [{ id, w, h }], arestas: [{ id, de, para }], direcao: 'direita' | 'baixo' | 'mapa'.
 * Devolve `lugar` (canto de cima a esquerda de cada bloco) e `passa` (ponto por onde a seta comprida desvia).
 */
export function organizar(nos, arestas, { direcao = 'direita', vaoCamada = 90, vao = 32 } = {}) {
  const ids = new Set(nos.map((n) => n.id))
  const validas = arestas.filter((a) => a.de !== a.para && ids.has(a.de) && ids.has(a.para))
  const deitado = direcao !== 'baixo'
  const medida = nos.map((n) => ({ id: n.id, a: deitado ? n.w : n.h, b: deitado ? n.h : n.w }))
  const tam = new Map(nos.map((n) => [n.id, n]))
  const saida = { lugar: new Map(), passa: new Map() }
  let desce = 0
  for (const g of gruposLigados(medida, validas)) {
    const gi = new Set(g.map((n) => n.id))
    const ga = validas.filter((a) => gi.has(a.de))
    const r = (direcao === 'mapa' ? dosDoisLados : emCamadas)(g, ga, vaoCamada, vao)
    const caixas = g.map((n) => ({ n, p: r.lugar.get(n.id) }))
    const a0 = Math.min(...caixas.map(({ n, p }) => p.a - n.a / 2))
    const b0 = Math.min(...caixas.map(({ n, p }) => p.b - n.b / 2))
    const xy = (p) => (deitado ? { x: p.a - a0, y: p.b - b0 + desce } : { x: p.b - b0 + desce, y: p.a - a0 })
    for (const { n, p } of caixas) { const c = xy(p); const t = tam.get(n.id); saida.lugar.set(n.id, { x: Math.round(c.x - t.w / 2), y: Math.round(c.y - t.h / 2) }) }
    r.passa.forEach((p, id) => saida.passa.set(id, xy(p)))
    desce += Math.max(...caixas.map(({ n, p }) => p.b + n.b / 2)) - b0 + vao * 2
  }
  return saida
}
