// estado: casa
// Fatia 39, comeco (T39.3, so desenho; a T39.7 completa com o gesto, o menu e o Ctrl+Z):
// 1. dois stickies e dois conectores por `aplicar`: A->B (curvo, cheio, seta no fim) e B->t1 (contexto, tracejado);
// 2. as duas linhas aparecem, com a ponta de cada uma na borda do no (2 px fora), do lado que olha o outro no;
//    a de contexto tem a classe, o rotulo "contexto" e o traco tracejado;
// 3. arrasta o bloco A com o mouse: a linha A->B acompanha e continua presa na borda nova.
// Fotos: 1-ligados, 2-arrastado.
;(async () => {
  const { espera } = prova
  const r = {}
  const lousa = window.lousa
  const q = (s) => document.querySelector(s)
  const ate = async (condicao, vezes = 60) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return !!condicao()
  }
  const sticky = (id, texto, cor, x, y, largura, altura, z) => ({
    op: 'criar',
    bloco: { id, tipo: 'sticky', texto, cor, z, rev: 0, origem: { de: 'usuario' }, caixa: { x, y, largura, altura } },
  })
  const conector = (id, de, para, extra) => ({
    op: 'ligar',
    conector: { id, de, para, cor: 'verde', estilo: 'curvo', traco: 'cheio', setas: 'fim', origem: { de: 'usuario' }, ...extra },
  })
  const caminho = (id) => q(`.react-flow__edge[data-id="${id}"] path.react-flow__edge-path`)
  // primeiro e ultimo ponto do caminho (coordenadas da lousa)
  const pontas = (id) => {
    const n = (caminho(id)?.getAttribute('d') ?? '').match(/-?\d+(\.\d+)?/g)?.map(Number) ?? []
    return n.length < 4 ? null : { s: { x: n[0], y: n[1] }, t: { x: n[n.length - 2], y: n[n.length - 1] } }
  }
  // o ponto esta na borda da caixa, 2 px para fora (folga do pontoNoLado), e diz qual lado
  const ladoNaBorda = (p, c) => {
    const perto = (a, b) => Math.abs(a - b) <= 1.5
    const dentroX = p.x >= c.x - 3 && p.x <= c.x + c.largura + 3
    const dentroY = p.y >= c.y - 3 && p.y <= c.y + c.altura + 3
    if (dentroX && perto(p.y, c.y - 2)) return 'cima'
    if (dentroX && perto(p.y, c.y + c.altura + 2)) return 'baixo'
    if (dentroY && perto(p.x, c.x - 2)) return 'esquerda'
    if (dentroY && perto(p.x, c.x + c.largura + 2)) return 'direita'
    return null
  }
  const doc = async () => (await lousa.blocos.listar()).doc
  const caixaDe = async (id) => (await doc()).blocos.find((b) => b.id === id)?.caixa
  const T1 = { x: 40, y: 40, largura: 620, altura: 380 }

  await ate(() => !!q('[data-quadro="t1"]'))
  await espera(800)

  // 1. dois stickies abaixo do t1 e os dois conectores
  const resp = await lousa.blocos.aplicar([
    sticky('b_a', 'A', 'amarelo', 60, 500, 180, 140, 0),
    sticky('b_b', 'B', 'rosa', 440, 520, 160, 120, 1),
    conector('c_ab', { tipo: 'bloco', id: 'b_a' }, { tipo: 'bloco', id: 'b_b' }),
    conector('c_bt', { tipo: 'bloco', id: 'b_b' }, { tipo: 'quadro', id: 't1' }, { estilo: 'reto', traco: 'tracejado' }),
  ])
  r.recusadas = resp.recusadas
  r.desenhou = await ate(() => !!pontas('c_ab') && !!pontas('c_bt'))
  await espera(600)

  // 2. presas na borda certa
  const ab = pontas('c_ab')
  const bt = pontas('c_bt')
  const a = await caixaDe('b_a')
  const b = await caixaDe('b_b')
  r.ab = { pontas: ab, saiDe: ab && ladoNaBorda(ab.s, a), chegaEm: ab && ladoNaBorda(ab.t, b) }
  r.bt = { pontas: bt, saiDe: bt && ladoNaBorda(bt.s, b), chegaEm: bt && ladoNaBorda(bt.t, T1) }
  const aresta = q('.react-flow__edge[data-id="c_bt"]')
  r.classeContexto = !!aresta?.classList.contains('conector-contexto')
  r.tracejado = caminho('c_bt')?.style.strokeDasharray ?? ''
  r.cheio = caminho('c_ab')?.style.strokeDasharray ?? ''
  r.rotuloContexto = q('[data-conector="c_bt"]')?.textContent ?? ''
  r.setaNoFim = !!caminho('c_ab')?.getAttribute('marker-end')
  await prova.foto('1-ligados')

  // 3. arrasta o bloco A 200 px para baixo (na tela) e confere a linha nova
  const el = q('.react-flow__node-bloco[data-id="b_a"]')
  const box = el.getBoundingClientRect()
  const x = Math.round(box.left + box.width / 2)
  const y = Math.round(box.top + box.height / 2)
  const passos = [{ type: 'mouseMove', x, y }, { type: 'mouseDown', x, y, button: 'left', clickCount: 1 }]
  for (let i = 1; i <= 10; i++) passos.push({ type: 'mouseMove', x: x + i * 8, y: y + i * 20, button: 'left' })
  passos.push({ type: 'mouseUp', x: x + 80, y: y + 200, button: 'left', clickCount: 1 })
  await prova.eventos(passos)
  const antes = a
  let depois = antes
  for (let i = 0; i < 20 && depois.y === antes.y; i++) {
    await espera(250)
    depois = await caixaDe('b_a')
  }
  // a linha se redesenha depois do arraste: espera o caminho novo, saindo da caixa nova
  await ate(() => { const p = pontas('c_ab'); return !!p && !!ladoNaBorda(p.s, depois) })
  const ab2 = pontas('c_ab')
  r.arrastado = { caixa: depois, pontas: ab2, saiDe: ab2 && ladoNaBorda(ab2.s, depois), chegaEm: ab2 && ladoNaBorda(ab2.t, b) }
  r.acompanhou = !!ab2 && !!ab && (ab2.s.x !== ab.s.x || ab2.s.y !== ab.s.y)
  await prova.foto('2-arrastado')

  r.ok =
    r.recusadas.length === 0 && r.desenhou &&
    r.ab.saiDe === 'direita' && r.ab.chegaEm === 'esquerda' &&
    !!r.bt.saiDe && !!r.bt.chegaEm && r.classeContexto && r.tracejado.length > 0 && r.cheio === '' &&
    r.rotuloContexto === 'contexto' && r.setaNoFim &&
    depois.y > antes.y && r.acompanhou && !!r.arrastado.saiDe && !!r.arrastado.chegaEm
  return r
})()
