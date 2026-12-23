// node organizar.teste.mjs — nenhum bloco encosta em outro, em 3 direcoes e com desenhos sorteados.
import assert from 'node:assert/strict'
import { organizar } from './organizar.js'
let s = 7
const sorte = (n) => (s = (s * 48271) % 2147483647) % n
const seta = (de, para, i) => ({ id: `s${i}`, de, para })
const batem = (nos, l) => nos.some((a, i) => nos.slice(i + 1).some((b) => {
  const [p, q] = [l.get(a.id), l.get(b.id)]
  return p.x < q.x + b.w && q.x < p.x + a.w && p.y < q.y + b.h && q.y < p.y + a.h
}))
for (let rodada = 0; rodada < 400; rodada++) {
  const n = 1 + sorte(30)
  const nos = Array.from({ length: n }, (_, i) => ({ id: `n${i}`, w: 80 + sorte(240), h: 40 + sorte(200) }))
  const arestas = Array.from({ length: sorte(n * 2) }, (_, i) => seta(`n${sorte(n)}`, `n${sorte(n)}`, i))
  for (const direcao of ['direita', 'baixo', 'mapa']) {
    const { lugar } = organizar(nos, arestas, { direcao })
    assert.equal(lugar.size, n, `sumiu bloco (${direcao}, rodada ${rodada})`)
    assert.ok([...lugar.values()].every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)))
    assert.ok(!batem(nos, lugar), `blocos se sobrepoem (${direcao}, rodada ${rodada})`)
  }
}
// arvore: o pai fica no meio dos filhos
const caixa = (id) => ({ id, w: 100, h: 50 })
const arv = organizar(['p', 'a', 'b', 'c'].map(caixa), ['a', 'b', 'c'].map((f, i) => seta('p', f, i)))
assert.equal(arv.lugar.get('p').y, arv.lugar.get('b').y)
assert.ok(arv.lugar.get('a').x > arv.lugar.get('p').x)
// ciclo nao trava; 300 blocos rapido
organizar(['a', 'b'].map(caixa), [seta('a', 'b', 1), seta('b', 'a', 2)])
const t = performance.now()
organizar(Array.from({ length: 300 }, (_, i) => caixa(`n${i}`)), Array.from({ length: 299 }, (_, i) => seta(`n${Math.floor(i / 3)}`, `n${i + 1}`, i)))
console.log(`ok: 1200 arranjos sem encostar; 300 blocos em ${Math.round(performance.now() - t)} ms`)
