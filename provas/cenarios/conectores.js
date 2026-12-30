// estado: casa
// Fatia 39, T39.7 (prova completa dos conectores):
// 1-3. dois stickies e dois conectores por `aplicar` (A->B curvo; B->t1 contexto, tracejado); as pontas ficam na
//    borda certa, 2 px fora; arrastar o bloco A faz a linha acompanhar;
// 4. gestos de mouse (soltar decide pelo ponto): bolinha da direita de G1 ate G2 liga bloco->bloco; de G2 ate o corpo
//    do t1 liga bloco->quadro tracejado (classe de contexto); de G1 para o vazio a seta fica solta e o menu poe um
//    bloco de notas na ponta (Fatia 55); um Ctrl+Z tira o bloco e o outro, a seta; do handle "conector" do t1 ate o t2 so avisa e nao cria nada;
// 5. clique na linha A->B, estilo reta e seta nas duas pelo menu; o documento confere e um Ctrl+Z volta a seta;
// 6. frame com t1 e 5+ blocos dentro: arrastar pelo titulo leva os de dentro por igual, nao leva o t1 nem o de fora;
//    um Ctrl+Z volta tudo;
// 7. fechar o t1 apaga do documento os conectores bloco->quadro; 8. o `blocos.json` gravado fica em saida/<rodada>/dados/.
// Fotos: 1-ligados, 2-arrastado, 3-linhas, 4-menu, 5-frame.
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
  const T1 = { x: 40, y: 40, largura: 620, altura: 440 } // a caixa padrao das provas (estados.mjs)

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

  // 4. gestos de mouse. A janela escondida perde parte dos mouseMove: passos curtos com espera, e o que decide
  // e o ponto do mouseUp (elementFromPoint), que e o ponto exato pedido.
  const centro = (el) => {
    const c = el.getBoundingClientRect()
    return { x: Math.round(c.left + c.width / 2), y: Math.round(c.top + c.height / 2) }
  }
  const noDe = (id) => q(`.react-flow__node[data-id="${id}"]`)
  const bolinha = (id, lado) => noDe(id)?.querySelector(`[data-handleid="${lado}"]`)
  const puxar = async (de, para) => {
    await prova.eventos([{ type: 'mouseMove', x: de.x, y: de.y }, { type: 'mouseDown', x: de.x, y: de.y, button: 'left', clickCount: 1 }])
    for (let i = 1; i <= 8; i++) {
      await prova.eventos([{ type: 'mouseMove', x: de.x + Math.round(((para.x - de.x) * i) / 8), y: de.y + Math.round(((para.y - de.y) * i) / 8), button: 'left' }])
      await espera(80)
    }
    await espera(400)
    await prova.eventos([{ type: 'mouseUp', x: para.x, y: para.y, button: 'left', clickCount: 1 }])
    await espera(900)
  }
  const naTela = (px, py) => {
    const [, tx, ty, k] = q('.react-flow__viewport').style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/).map(Number)
    const base = q('.react-flow').getBoundingClientRect()
    return { x: Math.round(base.left + tx + px * k), y: Math.round(base.top + ty + py * k), k }
  }
  const atalho = async (keyCode, modifiers = []) => {
    await prova.eventos([{ type: 'keyDown', keyCode, modifiers }, { type: 'keyUp', keyCode, modifiers }])
    await espera(500)
  }
  const clicarEm = async (px, py) => {
    await prova.eventos([{ type: 'mouseMove', x: px, y: py }, { type: 'mouseDown', x: px, y: py, button: 'left', clickCount: 1 }, { type: 'mouseUp', x: px, y: py, button: 'left', clickCount: 1 }])
    await espera(400)
  }
  const ligacoes = async () => (await doc()).conectores
  const novosDe = async (antes) => (await ligacoes()).filter((c) => !antes.has(c.id))
  const ids = async () => new Set((await ligacoes()).map((c) => c.id))
  const blocosN = async () => (await doc()).blocos.length
  const avisos = () => document.querySelector('.lousa-aviso')?.textContent ?? ''

  await lousa.blocos.aplicar([sticky('g1', 'G1', 'verde', 860, 500, 160, 120, 2), sticky('g2', 'G2', 'azul', 1060, 500, 160, 120, 3)])
  await ate(() => !!noDe('g1') && !!noDe('g2'), 20)
  await espera(500)
  r.gestos = {}
  // 4a. bloco -> bloco
  let idsAntes = await ids()
  await puxar(centro(bolinha('g1', 'conector-direita')), centro(noDe('g2')))
  let novos = await novosDe(idsAntes)
  r.gestos.blocoBloco = novos.length === 1 && novos[0].de.id === 'g1' && novos[0].para.id === 'g2' && novos[0].para.tipo === 'bloco' &&
    novos[0].traco === 'cheio' && novos[0].setas === 'fim' && novos[0].estilo === 'curvo'
  // 4b. bloco -> corpo do terminal: contexto, tracejado
  idsAntes = await ids()
  await puxar(centro(bolinha('g2', 'conector-baixo')), centro(q('[data-quadro="t1"]')))
  novos = await novosDe(idsAntes)
  r.gestos.blocoQuadro = novos.length === 1 && novos[0].de.id === 'g2' && novos[0].para.tipo === 'quadro' && novos[0].para.id === 't1' && novos[0].traco === 'tracejado'
  r.gestos.classeContexto = !!novos[0] && (await ate(() => !!q(`.react-flow__edge[data-id="${novos[0].id}"]`), 12)) &&
    q(`.react-flow__edge[data-id="${novos[0].id}"]`).classList.contains('conector-contexto')
  await prova.foto('3-linhas')
  // 4c. bloco -> vazio: seta solta; o menu poe o bloco de notas na ponta
  idsAntes = await ids()
  const blocosAntes = await blocosN()
  const vazio = naTela(1000, 800)
  await puxar(centro(bolinha('g1', 'conector-baixo')), vazio)
  await ate(() => q('.menu-ponta-solta'), 12)
  r.gestos.nasceSolta = (await novosDe(idsAntes))[0]?.para.tipo === 'livre' && (await blocosN()) === blocosAntes
  ;[...document.querySelectorAll('.menu-ponta-solta button')].find((b) => b.textContent.includes('notas'))?.click()
  await espera(600)
  novos = await novosDe(idsAntes)
  r.gestos.stickyNasceu = novos.length === 1 && (await blocosN()) === blocosAntes + 1 && novos[0].de.id === 'g1' && novos[0].para.tipo === 'bloco'
  r.gestos.emEdicao = await ate(() => document.activeElement?.tagName === 'TEXTAREA', 12)
  await atalho('Escape')
  r.gestos.aindaExiste = (await blocosN()) === blocosAntes + 1
  await atalho('Z', ['control'])
  r.gestos.voltouSolta = (await novosDe(idsAntes))[0]?.para.tipo === 'livre'
  await atalho('Z', ['control'])
  r.gestos.umCtrlZTirouOsDois = (await blocosN()) === blocosAntes && (await ligacoes()).length === idsAntes.size
  // 4d. handle do terminal ate outro terminal: so avisa
  idsAntes = await ids()
  await puxar(centro(bolinha('t1', 'conector')), centro(q('[data-quadro="t2"]')))
  r.gestos.aviso = avisos()
  r.gestos.terminalTerminal = /terminais/.test(r.gestos.aviso) && (await ligacoes()).length === idsAntes.size

  // 5. clique na linha A->B: estilo reta e seta nas duas pelo menu; um Ctrl+Z volta a seta
  const meio = () => {
    const c = caminho('c_ab')
    const m = c.getPointAtLength(c.getTotalLength() * 0.3).matrixTransform(c.getScreenCTM())
    return { x: Math.round(m.x), y: Math.round(m.y) }
  }
  const linha = async () => (await ligacoes()).find((c) => c.id === 'c_ab')
  const escolher = async (grupo, nome) => {
    const b = [...(q('.menu-conector')?.querySelectorAll(`[aria-label="${grupo}"] button`) ?? [])].find((x) => x.textContent === nome)
    if (b) await clicarEm(centro(b).x, centro(b).y)
    await espera(300)
    return !!b
  }
  const m = meio()
  await clicarEm(m.x, m.y)
  r.menuAbriu = await ate(() => !!q('.menu-conector'), 12)
  await prova.foto('4-menu')
  const achou = [await escolher('Estilo', 'Reta'), await escolher('Começo', 'Seta')]
  const trocada = await linha()
  r.menu = { achou, estilo: trocada?.estilo, setas: trocada?.setas }
  await atalho('Escape')
  await atalho('Z', ['control'])
  const desfeita = await linha()
  r.menu.ctrlZVoltouSeta = desfeita?.setas === 'fim' && desfeita?.estilo === 'reto'

  // 6. frame com o t1 e blocos dentro: arrastar pelo titulo leva os de dentro por igual
  const caixaF = { x: 20, y: 20, largura: 800, altura: 800 }
  const dentroDe = async () =>
    (await doc()).blocos
      .filter((b) => b.tipo !== 'frame' && b.caixa.x >= caixaF.x && b.caixa.y >= caixaF.y && b.caixa.x + b.caixa.largura <= caixaF.x + caixaF.largura && b.caixa.y + b.caixa.altura <= caixaF.y + caixaF.altura)
      .map((b) => b.id)
  const resp6 = await lousa.blocos.aplicar([
    { op: 'criar', bloco: { id: 'f1', tipo: 'frame', titulo: 'Entrega', cor: 'azul', z: 0, rev: 0, origem: { de: 'usuario' }, caixa: caixaF } },
    ...[60, 200, 340, 480, 620].map((px, i) => sticky(`s${i + 1}`, `S${i + 1}`, 'amarelo', px, 440, 100, 80, 5)),
  ])
  r.recusadas6 = resp6.recusadas
  await ate(() => !!noDe('f1') && !!noDe('s5'), 20)
  await espera(600)
  // desce e afasta a vista (botao do meio): com o titulo colado na borda a lousa rolaria sozinha no arraste
  await prova.eventos([
    { type: 'mouseMove', x: 700, y: 760 }, { type: 'mouseDown', x: 700, y: 760, button: 'middle', clickCount: 1 },
    { type: 'mouseMove', x: 750, y: 830, button: 'middle' }, { type: 'mouseMove', x: 800, y: 900, button: 'middle' },
    { type: 'mouseUp', x: 800, y: 900, button: 'middle', clickCount: 1 },
  ])
  await espera(600)
  const dentro = await dentroDe()
  const xDe = async (id) => (await doc()).blocos.find((b) => b.id === id)?.caixa.x
  const ver = [...dentro, 'f1', 'g1', 'g2']
  const antesX = {}
  for (const id of ver) antesX[id] = await xDe(id)
  r.dentro = dentro
  const t1Antes = q('[data-quadro="t1"]').getBoundingClientRect()
  const tc = centro(q('.react-flow__node[data-id="f1"] .bloco-frame-titulo'))
  const passo = Math.round(200 * naTela(0, 0).k)
  await prova.eventos([{ type: 'mouseMove', x: tc.x, y: tc.y }, { type: 'mouseDown', x: tc.x, y: tc.y, button: 'left', clickCount: 1 }])
  for (let i = 1; i <= 10; i++) {
    await prova.eventos([{ type: 'mouseMove', x: tc.x + Math.round((passo * i) / 10), y: tc.y, button: 'left' }])
    await espera(80)
  }
  await espera(1200)
  await prova.eventos([{ type: 'mouseUp', x: tc.x + passo, y: tc.y, button: 'left', clickCount: 1 }])
  await espera(1500)
  const andou = {}
  for (const id of ver) andou[id] = (await xDe(id)) - antesX[id]
  r.andou = andou
  const t1Depois = q('[data-quadro="t1"]').getBoundingClientRect()
  // o mouse sintetico da janela escondida anda so parte do pedido: o que vale e andar e andar IGUAL
  r.frame = {
    cincoOuMais: ['s1', 's2', 's3', 's4', 's5'].every((id) => dentro.includes(id)),
    andou: andou.f1 > 0,
    deDentroIguais: dentro.every((id) => andou[id] === andou.f1),
    foraParados: andou.g1 === 0 && andou.g2 === 0,
    t1Parado: Math.abs(t1Depois.left - t1Antes.left) < 1 && Math.abs(t1Depois.top - t1Antes.top) < 1,
  }
  await prova.foto('5-frame')
  await atalho('Z', ['control'])
  const voltou = {}
  for (const id of ver) voltou[id] = await xDe(id)
  r.frame.umCtrlZVoltou = ver.every((id) => voltou[id] === antesX[id])

  // 7. fechar o t1 apaga do documento os conectores bloco->quadro
  const comT1 = (await ligacoes()).filter((c) => c.para.id === 't1' || c.de.id === 't1').length
  q('[data-quadro="t1"] .botao-fechar').click()
  await espera(300)
  q('[data-quadro="t1"] .fechar-botoes .botao-perigo').click()
  await ate(() => !q('[data-quadro="t1"]'), 40)
  await espera(800)
  const restantes = await ligacoes()
  r.fechar = { comT1Antes: comT1, sobrou: restantes.filter((c) => c.para.id === 't1' || c.de.id === 't1').length, blocoBlocoFicou: restantes.some((c) => c.id === 'c_ab') }

  // 8. espera a gravacao agrupada do blocos.json (saida/<rodada>/dados/, conferido a mao depois da prova)
  await espera(2500)
  r.semErro = !q('.lousa-erro')

  const g = r.gestos
  r.ok =
    r.recusadas.length === 0 && r.desenhou &&
    r.ab.saiDe === 'direita' && r.ab.chegaEm === 'esquerda' &&
    !!r.bt.saiDe && !!r.bt.chegaEm && r.classeContexto && r.tracejado.length > 0 && r.cheio === '' &&
    r.rotuloContexto === 'contexto' && r.setaNoFim &&
    depois.y > antes.y && r.acompanhou && !!r.arrastado.saiDe && !!r.arrastado.chegaEm &&
    g.blocoBloco && g.blocoQuadro && g.classeContexto && g.nasceSolta && g.voltouSolta && g.stickyNasceu && g.emEdicao && g.aindaExiste && g.umCtrlZTirouOsDois && g.terminalTerminal &&
    r.menuAbriu && r.menu.achou.every(Boolean) && r.menu.estilo === 'reto' && r.menu.setas === 'ambas' && r.menu.ctrlZVoltouSeta &&
    r.recusadas6.length === 0 && Object.values(r.frame).every(Boolean) &&
    r.fechar.comT1Antes === 2 && r.fechar.sobrou === 0 && r.fechar.blocoBlocoFicou && r.semErro
  return r
})()
