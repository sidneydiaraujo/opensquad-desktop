// estado: casa
// Fatia 38 (T38.9), rode com a opcao `nota` (node provas/rodar.mjs blocos nota). Substitui `notas`:
// 1. a nota antiga do estado.json aparece como bloco de texto, mesmo lugar e texto;
// 2. Ctrl+K "Nova forma" cria; a barra troca para losango, cor rosa e fonte serifa (Lora carregada de verdade);
// 3. Ctrl+D duplica; Delete apaga a copia; Ctrl+Z volta a copia; Ctrl+Y apaga de novo;
// 4. foco no terminal: Delete e Ctrl+Z nao mexem em bloco; "v" vai ao terminal e o modo fica;
// 5. bloco em edicao: "v" fica no texto; foco na lousa: "v" troca o modo;
// 6. dois blocos selecionados, cor pela barra, os dois mudam; um Ctrl+Z volta os dois;
// 7. o que ficou na tela bate com o documento do main e, depois da gravacao agrupada, com o blocos.json
//    (confira em saida/<rodada>/dados/blocos.json: a prova nao reabre a janela, ver provas/README.md).
// Fotos: 2-forma, 3-duplicada, 6-duas-cores.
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
  const atalho = async (keyCode, modifiers) => {
    await prova.eventos([{ type: 'keyDown', keyCode, modifiers }, { type: 'keyUp', keyCode, modifiers }])
    await espera(500)
  }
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
    await espera(300)
  }
  const preencher = (campo, valor) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(campo, valor)
    campo.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const doc = async () => (await lousa.blocos.listar()).doc
  const ids = async () => (await doc()).blocos.map((b) => b.id).sort()
  const no = (id) => q(`.react-flow__node-bloco[data-id="${id}"]`)
  const modo = () => q('.barra-ferramentas-botao.ativa')?.dataset.ferramenta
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
  // a barra se recentraliza depois de cada mudanca (a largura muda): so clica quando a posicao parou
  const parado = async (seletor) => {
    let antes = ''
    for (let i = 0; i < 20; i++) {
      const b = q(seletor)?.getBoundingClientRect()
      const agora = b ? `${Math.round(b.left)},${Math.round(b.top)}` : ''
      if (agora && agora === antes) return q(seletor)
      antes = agora
      await espera(100)
    }
    return q(seletor)
  }
  const escolher = async (menu, rotulo) => {
    await clicar(await parado(`[data-menu="${menu}"] .barra-controle`))
    const botao = await ate(() => q(`.barra-menu button[aria-label^="${rotulo}"]`), 8)
    if (botao) await clicar(await parado(`.barra-menu button[aria-label^="${rotulo}"]`))
    await espera(400)
  }

  await ate(() => q('[data-quadro="t1"] .xterm-rows'), 120)
  await espera(1500)
  // todo aviso que aparecer na lousa fica anotado: so o "apagado" do Delete e esperado
  r.avisos = []
  new MutationObserver(() => {
    const t = q('.lousa-aviso, .lousa-erro')?.textContent
    if (t && r.avisos.at(-1) !== t) r.avisos.push(t)
  }).observe(document.querySelector('.lousa'), { childList: true, subtree: true, characterData: true })

  // 1. nota antiga virou bloco de texto
  const nota = (await doc()).blocos.find((b) => b.id === 'nota-velha')
  r.notaVirouBloco = nota?.tipo === 'texto' && nota.texto === '# Lembrete\nrevisar o plano' &&
    nota.caixa.x === 40 && nota.caixa.y === 1060
  r.semNotaNaTela = !q('.react-flow__node-nota') && !q('.botao-nova-nota')

  // 2. Ctrl+K "Nova forma"; barra: losango, rosa, serifa
  await soltar()
  const antes = await ids()
  await atalho('K', ['control'])
  await ate(() => q('.paleta-campo'), 20)
  preencher(q('.paleta-campo'), 'Nova forma')
  await espera(400)
  await tecla('Enter')
  await espera(1000)
  const depois = await ids()
  const forma = depois.find((id) => !antes.includes(id))
  r.formaCriada = !!forma
  await ate(() => !!no(forma), 20)
  // o centro da vista cai em cima do t1: a forma nasce no lugar livre mais perto, sem cobrir nenhum terminal (F19)
  const nasceu = (await doc()).blocos.find((b) => b.id === forma)
  const cobre = (a, b) => a.x < b.x + b.largura && b.x < a.x + a.largura && a.y < b.y + b.altura && b.y < a.y + a.altura
  r.formaForaDoTerminal = !!nasceu && !(await lousa.lousa.carregar()).quadros.some((t) => cobre(nasceu.caixa, t.caixa))
  // leva para a lousa livre, abaixo dos quadros, onde o resto da prova clica
  await lousa.blocos.aplicar([{ op: 'mover', caixas: [{ id: forma, caixa: { ...nasceu.caixa, x: 240, y: 640 } }] }])
  await ate(() => Math.round(no(forma).getBoundingClientRect().top) > 500, 12)
  // a forma nasce vazia e em edicao: Esc sai do texto, o clique seleciona
  await tecla('Escape')
  await soltar()
  await clicar(no(forma))
  r.barraNaForma = await ate(() => !!q('.barra-selecao [data-menu="forma"]'), 12)
  await escolher('forma', 'Losango')
  await escolher('cor', 'Rosa')
  await escolher('fonte', 'Serifa')
  const bForma = (await doc()).blocos.find((b) => b.id === forma)
  r.formaGravada = { forma: bForma?.forma, cor: bForma?.cor, fonte: bForma?.fonte }
  const textoForma = no(forma)?.querySelector('.bloco-texto')
  r.familia = textoForma ? getComputedStyle(textoForma).fontFamily : null
  await document.fonts.load("16px 'Lora'")
  r.loraCarregada = document.fonts.check("16px 'Lora'")
  await prova.foto('2-forma')

  // 3. Ctrl+D, Delete, Ctrl+Z, Ctrl+Y
  await atalho('D', ['control'])
  const comCopia = await ids()
  const copia = comCopia.find((id) => !depois.includes(id))
  r.duplicou = !!copia
  await ate(() => !!no(copia), 12)
  await prova.foto('3-duplicada')
  await atalho('Delete', [])
  r.apagouCopia = !(await ids()).includes(copia) && (await ids()).includes(forma)
  await atalho('Z', ['control'])
  r.voltouCopia = (await ids()).includes(copia)
  await atalho('Y', ['control'])
  r.apagouDeNovo = !(await ids()).includes(copia)

  // 4. foco no terminal: Delete e Ctrl+Z nao mexem em bloco; "v" vai ao terminal
  await soltar()
  await clicar(no(forma))
  const noTerminalAntes = await ids()
  q('[data-quadro="t1"] .xterm-helper-textarea').focus()
  await atalho('Delete', [])
  await atalho('Z', ['control'])
  for (let i = 0; i < 3; i++) await tecla('V')
  r.terminalNaoMexe = JSON.stringify(await ids()) === JSON.stringify(noTerminalAntes)
  r.vNoTerminal = await ate(() => /vvv/.test(terminal()), 20)
  r.modoAposTerminal = modo()
  await tecla('Escape')

  // 5. bloco em edicao: "v" fica no texto; foco na lousa: "v" troca o modo
  await soltar()
  const dentro = no(forma)?.querySelector('.bloco-leitura')
  if (dentro) {
    const b = dentro.getBoundingClientRect()
    const x = Math.round(b.left + b.width / 2)
    const y = Math.round(b.top + b.height / 2)
    await prova.eventos([{ type: 'mouseDown', x, y, button: 'left', clickCount: 2 }, { type: 'mouseUp', x, y, button: 'left', clickCount: 2 }])
  }
  r.editando = await ate(() => !!no(forma)?.querySelector('textarea'), 12)
  no(forma)?.querySelector('textarea')?.focus()
  await tecla('V')
  await espera(300)
  r.vNoTexto = /v/i.test(no(forma)?.querySelector('textarea')?.value ?? '')
  r.modoAposTexto = modo()
  await tecla('Escape')
  await soltar()
  await espera(600)
  await tecla('V')
  await espera(300)
  r.modoAposV = modo()
  await tecla('V')
  await espera(300)

  // 6. dois blocos, cor pela barra; um Ctrl+Z volta os dois
  const bF = (await doc()).blocos.find((b) => b.id === forma)
  await lousa.blocos.aplicar([
    { op: 'criar', bloco: { id: 'b_vizinho', tipo: 'sticky', texto: 'Vizinho', cor: 'amarelo', z: bF.z + 1, rev: 0, origem: { de: 'usuario' },
      caixa: { x: bF.caixa.x + bF.caixa.largura + 40, y: bF.caixa.y, largura: 160, altura: 160 } } },
  ])
  await ate(() => !!no('b_vizinho'), 12)
  await soltar()
  await clicar(no(forma))
  await prova.eventos([{ type: 'keyDown', keyCode: 'Control' }])
  await clicar(no('b_vizinho'), true)
  await prova.eventos([{ type: 'keyUp', keyCode: 'Control' }])
  r.doisSelecionados = document.querySelectorAll('.react-flow__node-bloco.selected').length
  await escolher('cor', 'Verde')
  const cores = async () => (await doc()).blocos.filter((b) => b.id === forma || b.id === 'b_vizinho').map((b) => b.cor)
  r.coresDepois = await cores()
  await prova.foto('6-duas-cores')
  await soltar()
  await atalho('Z', ['control'])
  r.coresDepoisDoZ = await cores()

  // 7. a tela bate com o documento; espera a gravacao agrupada do blocos.json
  const final = (await doc()).blocos.find((b) => b.id === forma)
  const el = no(forma)
  r.final = { forma: final?.forma, cor: final?.cor, fonte: final?.fonte, caixa: final?.caixa }
  r.telaBate = !!el && el.querySelector('.fonte-serifa') !== null &&
    Math.round(parseFloat(el.style.transform.match(/translate\(([-\d.]+)px/)?.[1] ?? 'NaN')) === final?.caixa.x
  await espera(2500)

  r.ok =
    r.avisos.every((a) => /apagado|espaço livre/.test(a)) && r.formaForaDoTerminal && r.notaVirouBloco && r.semNotaNaTela && r.formaCriada && r.barraNaForma &&
    r.formaGravada.forma === 'losango' && r.formaGravada.cor === 'rosa' && r.formaGravada.fonte === 'serifa' &&
    /Lora/.test(r.familia ?? '') && r.loraCarregada &&
    r.duplicou && r.apagouCopia && r.voltouCopia && r.apagouDeNovo &&
    r.terminalNaoMexe && r.vNoTerminal && r.modoAposTerminal === 'mover' &&
    r.editando && r.vNoTexto && r.modoAposTexto === 'mover' && r.modoAposV === 'selecionar' &&
    r.doisSelecionados === 2 && r.coresDepois.every((c) => c === 'verde') &&
    JSON.stringify(r.coresDepoisDoZ) === JSON.stringify(['rosa', 'amarelo']) &&
    r.final.forma === 'losango' && r.final.cor === 'rosa' && r.final.fonte === 'serifa' && r.telaBate
  return r
})()
