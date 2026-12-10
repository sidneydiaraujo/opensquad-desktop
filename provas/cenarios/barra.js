// estado: casa
// Fatia 38 (T38.5): barra da selecao dos blocos. Dois stickies (amarelo e rosa) selecionados com Ctrl+clique
// de verdade mostram a barra com a bolinha mista; o menu de cor abre, a tecla 6 pinta os dois de azul, Esc fecha;
// um Ctrl+Z volta os dois de uma vez (um passo so). Forma sozinha mostra forma e borda; texto mostra o tamanho.
// Fotos: 1-dois, 2-menu-cor, 3-forma, 4-menu-fonte.
;(async () => {
  const { espera } = prova
  const r = {}
  const lousa = window.lousa
  const q = (s) => document.querySelector(s)
  const ate = async (condicao, vezes = 60) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return !!condicao()
  }
  const tecla = (keyCode, modifiers = []) =>
    prova.eventos([
      { type: 'keyDown', keyCode, modifiers },
      { type: 'char', keyCode, modifiers },
      { type: 'keyUp', keyCode, modifiers },
    ])
  const clicar = async (el, ctrl = false) => {
    const b = el.getBoundingClientRect()
    const x = Math.round(b.left + b.width / 2)
    const y = Math.round(b.top + b.height / 2)
    const modifiers = ctrl ? ['control'] : []
    await prova.eventos([
      { type: 'mouseMove', x, y },
      { type: 'mouseDown', x, y, button: 'left', clickCount: 1, modifiers },
      { type: 'mouseUp', x, y, button: 'left', clickCount: 1, modifiers },
    ])
    await espera(250)
  }
  const doc = async () => (await lousa.blocos.listar()).doc
  const no = (id) => q(`.react-flow__node-bloco[data-id="${id}"]`)
  const livre = () => {
    for (const [x, y] of [[innerWidth - 40, innerHeight - 240], [innerWidth - 40, 300], [innerWidth / 2, innerHeight - 20]]) {
      if (document.elementFromPoint(x, y)?.classList.contains('react-flow__pane')) return { x: Math.round(x), y: Math.round(y) }
    }
    return { x: 5, y: 5 }
  }
  const soltar = async () => {
    const p = livre()
    await prova.eventos([{ type: 'mouseDown', ...p, button: 'left', clickCount: 1 }, { type: 'mouseUp', ...p, button: 'left', clickCount: 1 }])
    await espera(300)
  }

  await ate(() => q('[data-quadro="t1"] .xterm-rows'), 120)
  const atual = await doc()
  if (atual.blocos.length) await lousa.blocos.aplicar([{ op: 'remover', ids: atual.blocos.map((b) => b.id) }])
  // perto do centro da vista atual, para os quatro aparecerem
  const pane = q('.react-flow__pane').getBoundingClientRect()
  const vp = q('.react-flow__viewport').style.transform
  const [, tx, ty, k] = vp.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/).map(Number)
  const cx = (pane.width / 2 - tx) / k
  // os quadros (t1 e t2) ocupam o centro da vista; os blocos ficam logo abaixo deles, em lousa livre
  const cy = (pane.height / 2 - ty) / k + 200
  const base = (id, x, y, largura = 160, altura = 160) => ({
    id, caixa: { x: Math.round(cx + x), y: Math.round(cy + y), largura, altura }, z: 0, rev: 0, origem: { de: 'usuario' },
  })
  await lousa.blocos.aplicar([
    { op: 'criar', bloco: { ...base('b_s1', -360, -80), tipo: 'sticky', texto: 'Um', cor: 'amarelo' } },
    { op: 'criar', bloco: { ...base('b_s2', -180, -80), tipo: 'sticky', texto: 'Dois', cor: 'rosa' } },
    { op: 'criar', bloco: { ...base('b_f1', 40, -80, 200, 120), tipo: 'forma', forma: 'losango', texto: 'Forma', cor: 'azul', borda: 'verde' } },
    { op: 'criar', bloco: { ...base('b_t1', 40, 120, 260, 60), tipo: 'texto', texto: 'Texto', tamanho: 'm' } },
  ])
  r.naTela = await ate(() => !!no('b_t1'))
  await espera(600)

  // 1. dois stickies com Ctrl+clique: barra com a bolinha mista, sem forma nem tamanho
  await soltar()
  await clicar(no('b_s1'))
  await prova.eventos([{ type: 'keyDown', keyCode: 'Control' }])
  await clicar(no('b_s2'), true)
  await prova.eventos([{ type: 'keyUp', keyCode: 'Control' }])
  r.barra = await ate(() => !!q('.barra-selecao'), 12)
  r.selecionados = document.querySelectorAll('.react-flow__node-bloco.selected').length
  r.controles = [...document.querySelectorAll('.barra-selecao [data-menu]')].map((e) => e.dataset.menu)
  r.mista = /conic-gradient/.test(q('.barra-selecao .barra-bolinha')?.style.background ?? '')
  const caixa = q('.barra-selecao')?.getBoundingClientRect()
  r.altura = caixa ? Math.round(caixa.height) : null
  await prova.foto('1-dois')

  // 2. menu de cor; a tecla 6 pinta os dois de azul; Esc fecha
  await clicar(q('[data-menu="cor"] .barra-controle'))
  r.menuCor = await ate(() => !!q('.barra-menu-cores'), 8)
  r.bolinhasNoMenu = document.querySelectorAll('.barra-menu-cores button').length
  await prova.foto('2-menu-cor')
  await tecla('6')
  await espera(500)
  r.depoisDa6 = (await doc()).blocos.filter((b) => b.tipo === 'sticky').map((b) => b.cor)
  await tecla('Escape')
  await espera(300)
  r.escFechou = !q('.barra-menu')
  r.focoVoltou = document.activeElement?.classList.contains('barra-controle') ?? false

  // 3. um Ctrl+Z volta os dois (foco na lousa, fora da barra)
  await soltar()
  await tecla('Z', ['control'])
  await espera(500)
  r.depoisDoCtrlZ = (await doc()).blocos.filter((b) => b.tipo === 'sticky').map((b) => b.cor)

  // 4. forma sozinha: cor, borda, forma e fonte
  await soltar()
  await clicar(no('b_f1'))
  await ate(() => !!q('.barra-selecao'), 8)
  r.controlesForma = [...document.querySelectorAll('.barra-selecao [data-menu]')].map((e) => e.dataset.menu)
  await prova.foto('3-forma')

  // 5. texto: fonte e tamanho; menu de fontes
  await soltar()
  await clicar(no('b_t1'))
  await ate(() => !!q('.barra-selecao'), 8)
  r.controlesTexto = [...document.querySelectorAll('.barra-selecao [data-menu]')].map((e) => e.dataset.menu)
  await clicar(q('[data-menu="fonte"] .barra-controle'))
  r.fontesNoMenu = document.querySelectorAll('.barra-menu-fontes button').length
  await prova.foto('4-menu-fonte')
  await tecla('Escape')

  // 6. nada selecionado: a barra some
  await soltar()
  r.someSemSelecao = !q('.barra-selecao')

  r.ok =
    r.barra && r.selecionados === 2 && r.mista && r.altura === 36 && r.menuCor && r.bolinhasNoMenu === 10 &&
    r.depoisDa6.every((c) => c === 'azul') && r.escFechou &&
    JSON.stringify(r.depoisDoCtrlZ) === JSON.stringify(['amarelo', 'rosa']) &&
    r.controlesForma.includes('forma') && r.controlesTexto.includes('fonte') && r.fontesNoMenu === 8 && r.someSemSelecao
  return r
})()
