// estado: casa
// Fatia 38 (T38.6): tecla V troca seta e mao. "v" num terminal fica no terminal; "v" num bloco em edicao fica no
// texto; "v" com foco na lousa acende o outro botao, troca o modo e o cursor. Os dois botoes da barra de
// ferramentas (0.4.19) tambem trocam.
// Fotos: 1-mover, 2-selecionar.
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
  const modo = () => q('.barra-ferramentas-botao.ativa')?.dataset.ferramenta
  const titulo = () => q('.barra-ferramentas-botao.ativa')?.getAttribute('aria-label')
  const cursor = () => getComputedStyle(q('.react-flow__pane')).cursor
  const terminal = () => [...document.querySelectorAll('[data-quadro="t1"] .xterm-rows > div')].map((d) => d.textContent).join('\n')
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
  await espera(1500)
  r.inicio = { modo: modo(), titulo: titulo(), cursor: cursor() }
  await prova.foto('1-mover')

  // 1. "v" no terminal: vai para o terminal, o modo fica
  q('[data-quadro="t1"] .xterm-helper-textarea').focus()
  for (let i = 0; i < 3; i++) await tecla('V')
  r.noTerminal = await ate(() => /vvv/.test(terminal()), 20)
  r.modoDepoisDoTerminal = modo()
  await tecla('Escape')

  // 2. "v" num bloco em edicao: fica no texto
  const atual = (await lousa.blocos.listar()).doc
  if (atual.blocos.length) await lousa.blocos.aplicar([{ op: 'remover', ids: atual.blocos.map((b) => b.id) }])
  const pane = q('.react-flow__pane').getBoundingClientRect()
  const [, tx, ty, k] = q('.react-flow__viewport').style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/).map(Number)
  const caixa = { x: Math.round((pane.width / 2 - tx) / k), y: Math.round((pane.height / 2 - ty) / k), largura: 200, altura: 200 }
  await lousa.blocos.aplicar([
    { op: 'criar', bloco: { id: 'b_v', caixa, z: 0, rev: 0, origem: { de: 'usuario' }, tipo: 'sticky', texto: '', cor: 'amarelo' } },
  ])
  // sticky vazio ja nasce em edicao
  r.editando = await ate(() => !!q('.react-flow__node-bloco[data-id="b_v"] textarea'), 20)
  await espera(800)
  r.focoAntes = document.activeElement?.className ?? null
  q('.react-flow__node-bloco[data-id="b_v"] textarea')?.focus()
  await espera(200)
  r.focoNoTexto = document.activeElement?.tagName ?? null
  for (let i = 0; i < 2; i++) await tecla('V')
  await espera(300)
  r.noTexto = q('.react-flow__node-bloco[data-id="b_v"] textarea')?.value ?? null
  r.modoDepoisDoTexto = modo()

  // 3. "v" com foco na lousa: troca o modo, o icone e o cursor
  await soltar()
  await espera(600)
  await tecla('V')
  await espera(300)
  r.depoisDoV = { modo: modo(), titulo: titulo(), cursor: cursor() }
  await prova.foto('2-selecionar')
  await tecla('V')
  await espera(300)
  r.depoisDoSegundoV = modo()

  // 4. o botao tambem troca
  q('[data-ferramenta="selecionar"]').click()
  await espera(300)
  r.depoisDoBotao = modo()
  r.acesos = document.querySelectorAll('.barra-ferramentas-botao.ativa').length
  q('[data-ferramenta="mover"]').click()
  await espera(300)
  r.voltouPelaMao = modo()
  await lousa.blocos.aplicar([{ op: 'remover', ids: ['b_v'] }])

  r.ok =
    r.inicio.modo === 'mover' && r.inicio.titulo?.startsWith('Mão') && r.inicio.cursor === 'grab' &&
    r.noTerminal && r.modoDepoisDoTerminal === 'mover' &&
    r.editando && /vv/i.test(r.noTexto ?? '') && r.modoDepoisDoTexto === 'mover' &&
    r.depoisDoV.modo === 'selecionar' && r.depoisDoV.titulo?.startsWith('Selecionar') && r.depoisDoV.cursor === 'default' &&
    r.depoisDoSegundoV === 'mover' && r.depoisDoBotao === 'selecionar' && r.acesos === 1 && r.voltouPelaMao === 'mover'
  return r
})()
