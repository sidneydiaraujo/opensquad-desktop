// estado: casa
// Fatia 39, T39.6 (frames):
// 1. Ctrl+K "Novo frame": nasce 800x500, titulo "Frame", cinza, ja com o titulo em edicao (campo com foco) e as
//    bolinhas escondidas; escrever e Enter grava o titulo e as bolinhas voltam; o frame fica atras de tudo;
// 2. um frame com o t1 e 5 stickies dentro e um sticky fora: clique no miolo vazio nao seleciona o frame; o laco
//    (tecla V) feito dentro do frame pega so os stickies de dentro; clique no titulo seleciona o frame;
// 3. arrastar o frame pelo titulo leva os 5 stickies, nao leva o t1 nem o de fora; um Ctrl+Z volta os 6;
// 4. a tela bate com o documento. Nao reabre a janela: o `blocos.json` fica em saida/<rodada>/dados/.
// Fotos: 1-novo, 2-frame, 3-arrastado.
;(async () => {
  const { espera } = prova
  const r = {}
  const lousa = window.lousa
  const q = (s) => document.querySelector(s)
  const ate = async (condicao, vezes = 60) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return !!condicao()
  }
  const atalho = async (keyCode, modifiers = []) => {
    await prova.eventos([{ type: 'keyDown', keyCode, modifiers }, { type: 'keyUp', keyCode, modifiers }])
    await espera(500)
  }
  const preencher = (campo, valor) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(campo, valor)
    campo.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const clicarEm = async (x, y) => {
    await prova.eventos([
      { type: 'mouseMove', x, y },
      { type: 'mouseDown', x, y, button: 'left', clickCount: 1 },
      { type: 'mouseUp', x, y, button: 'left', clickCount: 1 },
    ])
    await espera(400)
  }
  // lousa -> tela, pela transformacao da vista
  const naTela = (x, y) => {
    const [, tx, ty, k] = q('.react-flow__viewport').style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/).map(Number)
    const base = q('.react-flow').getBoundingClientRect()
    return { x: Math.round(base.left + tx + x * k), y: Math.round(base.top + ty + y * k), k }
  }
  const no = (id) => q(`.react-flow__node[data-id="${id}"]`)
  const doc = async () => (await lousa.blocos.listar()).doc
  const bloco = async (id) => (await doc()).blocos.find((b) => b.id === id)
  const x = async (id) => (await bloco(id))?.caixa.x
  const sticky = (id, texto, px, py) => ({
    op: 'criar',
    bloco: { id, tipo: 'sticky', texto, cor: 'amarelo', z: 5, rev: 0, origem: { de: 'usuario' }, caixa: { x: px, y: py, largura: 100, altura: 80 } },
  })
  const selecionados = () => [...document.querySelectorAll('.react-flow__node.selected')].map((n) => n.dataset.id).sort()

  await ate(() => !!q('[data-quadro="t1"]'))
  await espera(1000)

  // 1. Ctrl+K "Novo frame"
  const antes = new Set((await doc()).blocos.map((b) => b.id))
  await atalho('K', ['control'])
  await ate(() => q('.paleta-campo'), 20)
  preencher(q('.paleta-campo'), 'Novo frame')
  await espera(400)
  await atalho('Enter')
  await espera(800)
  const novo = (await doc()).blocos.find((b) => !antes.has(b.id))
  r.novo = novo && { tipo: novo.tipo, titulo: novo.titulo, cor: novo.cor, l: novo.caixa.largura, a: novo.caixa.altura }
  r.novoBateComPlano = novo?.tipo === 'frame' && novo.titulo === 'Frame' && novo.cor === 'cinza' && novo.caixa.largura === 800 && novo.caixa.altura === 500
  await ate(() => !!no(novo?.id), 20)
  r.tituloEmEdicao = await ate(() => document.activeElement === q('.bloco-frame-campo'), 12)
  r.bolinhasEscondidas = no(novo.id).querySelectorAll('.bolinha-bloco').length === 0
  await prova.foto('1-novo')
  preencher(q('.bloco-frame-campo'), 'Sprint 12')
  await atalho('Enter')
  r.campoFechou = !q('.bloco-frame-campo')
  r.bolinhasVoltaram = await ate(() => no(novo.id).querySelectorAll('.bolinha-bloco').length === 4, 12)
  r.tituloGravado = (await bloco(novo.id))?.titulo === 'Sprint 12'
  r.tituloNaTela = q(`.react-flow__node[data-id="${novo.id}"] .bloco-frame-titulo`)?.textContent === 'Sprint 12'
  r.atrasDeTudo = Number(no(novo.id).style.zIndex) < -2500
  await lousa.blocos.aplicar([{ op: 'remover', ids: [novo.id] }])
  await espera(500)

  // 2. frame com o t1 e 5 stickies dentro, um sticky fora. Os stickies ficam em y 540: desde o F5 (quadro mais alto)
  // o t1 cobre o frame ate ~y 470, e o laco e o miolo precisam de lousa livre
  const ops = [
    { op: 'criar', bloco: { id: 'f1', tipo: 'frame', titulo: 'Entrega', cor: 'azul', z: 0, rev: 0, origem: { de: 'usuario' }, caixa: { x: 20, y: 20, largura: 800, altura: 640 } } },
    ...[60, 200, 340, 480, 620].map((px, i) => sticky(`s${i + 1}`, `S${i + 1}`, px, 540)),
    sticky('fora', 'fora', 900, 540),
  ]
  r.recusadas = (await lousa.blocos.aplicar(ops)).recusadas
  await ate(() => !!no('f1') && !!no('fora'), 20)
  await espera(600)
  await prova.foto('2-frame')

  // clique no miolo vazio nao seleciona o frame (o ponto cai na lousa, nao no no do frame)
  let miolo = naTela(770, 600)
  r.mioloSemNo = !document.elementFromPoint(miolo.x, miolo.y)?.closest('.react-flow__node')
  await clicarEm(miolo.x, miolo.y)
  r.mioloNaoSelecionou = !selecionados().includes('f1')

  // laco (V = modo selecionar) dentro do frame: pega s1 e s2, nao o frame nem o t1
  await atalho('V')
  const a = naTela(330, 645)
  const b = naTela(45, 525)
  r.lacoComeca = (() => { const e = document.elementFromPoint(a.x, a.y); return e ? `${e.tagName}.${String(e.className).slice(0, 40)}` : null })()
  // como a mao de uma pessoa: um movimento por quadro de animacao (a lousa le o mouse uma vez por quadro)
  await prova.eventos([{ type: 'mouseMove', x: a.x, y: a.y }, { type: 'mouseDown', x: a.x, y: a.y, button: 'left', clickCount: 1 }])
  for (let k = 1; k <= 10; k++) {
    await prova.eventos([{ type: 'mouseMove', x: Math.round(a.x + ((b.x - a.x) * k) / 10), y: Math.round(a.y + ((b.y - a.y) * k) / 10), button: 'left' }])
    await espera(30)
  }
  await prova.eventos([{ type: 'mouseUp', x: b.x, y: b.y, button: 'left', clickCount: 1 }])
  await espera(500)
  r.lacoPegou = selecionados()
  await atalho('V') // volta ao modo mover
  await clicarEm(miolo.x, miolo.y)

  // desce e afasta a vista (botao do meio): com o titulo colado na borda da lousa o React Flow rola sozinho no arraste
  await prova.eventos([
    { type: 'mouseMove', x: 700, y: 760 },
    { type: 'mouseDown', x: 700, y: 760, button: 'middle', clickCount: 1 },
    { type: 'mouseMove', x: 750, y: 830, button: 'middle' },
    { type: 'mouseMove', x: 800, y: 900, button: 'middle' },
    { type: 'mouseUp', x: 800, y: 900, button: 'middle', clickCount: 1 },
  ])
  await espera(600)
  miolo = naTela(770, 600)

  // clique no titulo seleciona o frame
  const titulo = q('.react-flow__node[data-id="f1"] .bloco-frame-titulo').getBoundingClientRect()
  const tc = { x: Math.round(titulo.left + titulo.width / 2), y: Math.round(titulo.top + titulo.height / 2) }
  await clicarEm(tc.x, tc.y)
  r.tituloSelecionou = selecionados().join() === 'f1'
  await clicarEm(miolo.x, miolo.y) // tira a selecao

  // 3. arrasta pelo titulo
  const antesX = {}
  for (const id of ['f1', 's1', 's2', 's3', 's4', 's5', 'fora']) antesX[id] = await x(id)
  const t1Antes = q('[data-quadro="t1"]').getBoundingClientRect()
  const passo = Math.round(200 * naTela(0, 0).k)
  // um passo por vez: o React Flow aplica o arraste a cada quadro de animacao, e a janela escondida os atrasa
  await prova.eventos([{ type: 'mouseMove', x: tc.x, y: tc.y }, { type: 'mouseDown', x: tc.x, y: tc.y, button: 'left', clickCount: 1 }])
  for (let i = 1; i <= 10; i++) {
    await prova.eventos([{ type: 'mouseMove', x: tc.x + Math.round((passo * i) / 10), y: tc.y, button: 'left' }])
    await espera(80)
  }
  await espera(1200)
  await prova.eventos([{ type: 'mouseUp', x: tc.x + passo, y: tc.y, button: 'left', clickCount: 1 }])
  await espera(1500)
  const depoisX = {}
  for (const id of Object.keys(antesX)) depoisX[id] = await x(id)
  const andou = (id) => depoisX[id] - antesX[id]
  r.andou = Object.fromEntries(Object.keys(antesX).map((id) => [id, andou(id)]))
  // quanto anda depende da janela escondida (o mouse sintetico anda ~metade do pedido): o que vale e os 6 andarem IGUAL
  r.cincoAndaramJuntos = andou('f1') >= 60 && ['s1', 's2', 's3', 's4', 's5'].every((id) => andou(id) === andou('f1'))
  r.foraParado = andou('fora') === 0
  const t1Depois = q('[data-quadro="t1"]').getBoundingClientRect()
  r.t1Parado = Math.abs(t1Depois.left - t1Antes.left) < 1 && Math.abs(t1Depois.top - t1Antes.top) < 1
  r.telaBate = Math.abs(no('s3').getBoundingClientRect().left - naTela(antesX.s3 + andou('s3'), 540).x) < 2
  await prova.foto('3-arrastado')

  // um Ctrl+Z volta os 6 de uma vez
  await atalho('Z', ['control'])
  const voltouX = {}
  for (const id of Object.keys(antesX)) voltouX[id] = await x(id)
  r.umCtrlZVoltou = Object.keys(antesX).every((id) => voltouX[id] === antesX[id])

  // 4. tela bate com o documento (so aviso inesperado nao pode existir)
  r.semAviso = !q('.lousa-erro')
  r.ok =
    r.novoBateComPlano && r.tituloEmEdicao && r.bolinhasEscondidas && r.campoFechou && r.bolinhasVoltaram && r.tituloGravado &&
    r.tituloNaTela && r.atrasDeTudo && r.recusadas.length === 0 && r.mioloSemNo && r.mioloNaoSelecionou &&
    r.lacoPegou.join() === 's1,s2' && r.tituloSelecionou && r.cincoAndaramJuntos && r.foraParado && r.t1Parado && r.telaBate &&
    r.umCtrlZVoltou && r.semAviso
  return r
})()
