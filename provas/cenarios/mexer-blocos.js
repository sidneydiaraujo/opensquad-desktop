// estado: casa
// 0.4.20 (usabilidade dos blocos): um sticky abaixo dos terminais.
// 1. primeiro clique so seleciona; o segundo (no bloco ja selecionado, sem arrastar) entra na edicao;
// 2. editando, arrastar pela moldura em volta do campo move o bloco;
// 3. bloco nao selecionado: apertar no texto e arrastar move, sem entrar na edicao;
// 4. selecionado: cursor de mao no bloco e de texto no texto; cantos de 11px; puxar o canto aumenta o bloco.
// 5. clicar na bolinha da direita cria um sticky igual ao lado, vazio, em edicao e ligado (um Ctrl+Z desfaz os dois).
// 6. caixa de texto (09/12): puxar o canto aumenta a letra junto e mantem a proporcao; um Ctrl+Z desfaz caixa e letra;
//    puxar a borda da direita so alarga, a letra fica.
// 7. os cantos da esquerda (de cima e de baixo) fazem o mesmo: a letra cresce e diminui com a largura.
// Fotos: 1-editando, 4-alcas, 5-clone, 6-letra-grande, 7-esquerda.
;(async () => {
  const { espera } = prova
  const r = { erros: [] }
  const lousa = window.lousa
  const q = (s) => document.querySelector(s)
  const ate = async (condicao, vezes = 40) => {
    for (let i = 0; i < vezes && !(await condicao()); i++) await espera(100)
    return !!(await condicao())
  }
  const passo = async (nome, corpo) => {
    try {
      await corpo()
    } catch (e) {
      r.erros.push(`${nome}: ${String((e && e.stack) || e)}`)
    }
  }
  const no = () => q('.react-flow__node-bloco[data-id="b_mexer"]')
  const caixaDoc = async () => (await lousa.blocos.listar()).doc.blocos.find((b) => b.id === 'b_mexer')?.caixa
  const centro = (el) => {
    const b = el.getBoundingClientRect()
    return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }
  }
  const clique = async (p) => {
    await prova.eventos([
      { type: 'mouseMove', ...p },
      { type: 'mouseDown', ...p, button: 'left', clickCount: 1 },
      { type: 'mouseUp', ...p, button: 'left', clickCount: 1 },
    ])
    await prova.foto('_')
    await espera(450)
  }
  const arrastar = async (de, dx, dy) => {
    r.inicioDoArrasto = (r.inicioDoArrasto ?? []).concat([{ x: Math.round(no().getBoundingClientRect().left), mouse: de.x }])
    const mover = (i) => ({ type: 'mouseMove', x: de.x + (dx * i) / 5, y: de.y + (dy * i) / 5, button: 'left', modifiers: ['leftButtonDown'] })
    await prova.eventos([{ type: 'mouseMove', ...de }, { type: 'mouseDown', ...de, button: 'left', clickCount: 1 }])
    // como a mao de verdade: um primeiro movimento curto (2px) passa do limiar de arrasto do React Flow (1px), que
    // comeca a contar dali; com passos de 12px a prova perdia 12px
    await prova.eventos([{ type: 'mouseMove', x: de.x + 2 * Math.sign(dx), y: de.y, button: 'left', modifiers: ['leftButtonDown'] }])
    await prova.foto('_')
    for (let i = 1; i <= 5; i++) {
      await prova.eventos([mover(i)])
      await prova.foto('_')
    }
    const fim = { x: de.x + dx, y: de.y + dy }
    // a janela escondida junta o ultimo pointermove com o mouseUp: repete o ponto final antes de soltar
    await prova.eventos([mover(5)])
    await prova.foto('_')
    r.meioDoArrasto = (r.meioDoArrasto ?? []).concat([{ x: Math.round(no().getBoundingClientRect().left), mouse: de.x + dx }])
    await prova.eventos([{ type: 'mouseUp', ...fim, button: 'left', clickCount: 1 }])
    await prova.foto('_')
    await espera(500)
  }
  const editando = () => !!no()?.querySelector('textarea')
  const vazio = () => {
    const pane = q('.react-flow__pane').getBoundingClientRect()
    return { x: Math.round(pane.left + pane.width * 0.85), y: Math.round(pane.top + pane.height * 0.62) }
  }

  await ate(() => !!q('[data-quadro="t1"]'), 60)
  await espera(1200)
  const pane = q('.react-flow__pane').getBoundingClientRect()
  const [, tx, ty, k] = q('.react-flow__viewport').style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/).map(Number)
  r.zoom = k
  const naLousa = (p) => ({ x: Math.round((p.x - pane.left - tx) / k), y: Math.round((p.y - pane.top - ty) / k) })
  const pos = naLousa({ x: pane.left + pane.width * 0.3, y: pane.top + pane.height * 0.5 })
  await lousa.blocos.aplicar([
    { op: 'criar', bloco: { id: 'b_mexer', tipo: 'sticky', texto: 'Mexa em mim', cor: 'amarelo', z: 50, rev: 0, origem: { de: 'usuario' },
      caixa: { x: pos.x, y: pos.y, largura: 200, altura: 160 } } },
  ])
  await ate(() => !!no(), 30)
  await prova.foto('_')

  await passo('1 clique edita', async () => {
    const texto = no().querySelector('.bloco-leitura')
    await clique(centro(texto))
    r.selecionouNoPrimeiro = no().classList.contains('selected')
    r.primeiroNaoEdita = !editando()
    await clique(centro(texto))
    r.segundoEdita = await ate(editando, 15)
    await prova.foto('1-editando')
  })

  await passo('2 moldura arrasta', async () => {
    const antes = await caixaDoc()
    const campo = no().querySelector('textarea').getBoundingClientRect()
    const borda = no().getBoundingClientRect()
    r.moldura = Math.round(campo.left - borda.left)
    // longe do meio da borda (la fica a bolinha de conexao)
    await arrastar({ x: Math.round((borda.left + campo.left) / 2), y: Math.round(borda.top + borda.height * 0.3) }, 60, 40)
    const depois = await caixaDoc()
    r.molduraMoveu = { dx: depois.x - antes.x, dy: depois.y - antes.y }
    r.aposMoldura = { editando: editando(), foco: document.activeElement?.tagName, selecionado: no().classList.contains('selected') }
  })

  await passo('3 arrasta sem editar', async () => {
    await prova.eventos([{ type: 'keyDown', keyCode: 'Escape' }, { type: 'keyUp', keyCode: 'Escape' }])
    await clique(vazio())
    r.aposVazio = { editando: editando(), selecionado: no().classList.contains('selected') }
    r.desmarcou = !no().classList.contains('selected') && !editando()
    const antes = await caixaDoc()
    const telaAntes = no().getBoundingClientRect()
    await arrastar(centro(no().querySelector('.bloco-leitura')), -50, 30)
    const telaDepois = no().getBoundingClientRect()
    r.telaMoveu = { dx: Math.round(telaDepois.left - telaAntes.left), dy: Math.round(telaDepois.top - telaAntes.top) }
    r.zoomDepois = q('.react-flow__viewport').style.transform
    const depois = await caixaDoc()
    r.textoMoveu = { dx: depois.x - antes.x, dy: depois.y - antes.y }
    await espera(400)
    r.naoEditouAoArrastar = !editando()
  })

  await passo('4 alcas', async () => {
    if (!no().classList.contains('selected')) await clique(centro(no().querySelector('.bloco-leitura')))
    r.cursorBloco = getComputedStyle(no()).cursor
    r.cursorTexto = getComputedStyle(no().querySelector('.bloco-leitura')).cursor
    const canto = no().querySelector('.react-flow__resize-control.handle.bottom.right')
    r.canto = canto ? Math.round(canto.getBoundingClientRect().width) : null
    r.bordas = no().querySelectorAll('.react-flow__resize-control.line.borda-bloco').length
    await prova.foto('4-alcas')
    const antes = await caixaDoc()
    await arrastar(centro(canto), 40, 30)
    const depois = await caixaDoc()
    r.cresceu = { l: depois.largura - antes.largura, a: depois.altura - antes.altura }
  })

  await passo('5 clone pela bolinha', async () => {
    if (!no().classList.contains('selected')) await clique(centro(no().querySelector('.bloco-leitura')))
    const antes = await lousa.blocos.listar()
    const bolinha = no().querySelector('.bolinha-bloco.react-flow__handle-right')
    await clique(centro(bolinha))
    const novo = async () => (await lousa.blocos.listar()).doc.blocos.find((b) => !antes.doc.blocos.some((a) => a.id === b.id))
    await ate(async () => !!(await novo()), 20)
    const clone = await novo()
    const origem = (await lousa.blocos.listar()).doc.blocos.find((b) => b.id === 'b_mexer')
    const depois = await lousa.blocos.listar()
    r.clone = clone && { tipo: clone.tipo, cor: clone.cor, texto: clone.texto, dx: clone.caixa.x - origem.caixa.x, dy: clone.caixa.y - origem.caixa.y,
      mesmoTamanho: clone.caixa.largura === origem.caixa.largura && clone.caixa.altura === origem.caixa.altura }
    r.cloneLigado = depois.doc.conectores.length - antes.doc.conectores.length
    const noClone = clone && q(`.react-flow__node-bloco[data-id="${clone.id}"]`)
    r.cloneEditando = await ate(() => !!noClone?.querySelector('textarea'), 15)
    r.focoNoClone = !!noClone && noClone.contains(document.activeElement)
    await prova.foto('5-clone')
  })

  await passo('6 letra da caixa de texto', async () => {
    const posT = naLousa({ x: pane.left + pane.width * 0.3, y: pane.top + pane.height * 0.8 })
    await lousa.blocos.aplicar([
      { op: 'criar', bloco: { id: 'b_letra', tipo: 'texto', texto: 'Todas', tamanho: 'titulo', z: 60, rev: 0, origem: { de: 'usuario' },
        caixa: { x: posT.x, y: posT.y, largura: 280, altura: 80 } } },
    ])
    const noT = () => q('.react-flow__node-bloco[data-id="b_letra"]')
    const docT = async () => (await lousa.blocos.listar()).doc.blocos.find((b) => b.id === 'b_letra')
    const letra = () => parseFloat(getComputedStyle(noT().querySelector('.bloco-livre')).fontSize)
    await ate(() => !!noT(), 30)
    // o clone do passo 5 ainda esta escrevendo: sai dele antes de escolher a caixa de texto
    await prova.eventos([{ type: 'keyDown', keyCode: 'Escape' }, { type: 'keyUp', keyCode: 'Escape' }])
    await clique(vazio())
    for (let i = 0; i < 3 && !noT().classList.contains('selected'); i++) await clique(centro(noT().querySelector('.bloco-md')))
    r.letraSelecionada = noT().classList.contains('selected')
    r.letraAntes = letra()
    await arrastar(centro(noT().querySelector('.react-flow__resize-control.handle.bottom.right')), 140, 10)
    await ate(async () => ((await docT()).escala ?? 1) > 1, 20)
    const d = await docT()
    r.letraCanto = { escala: d.escala, largura: d.caixa.largura, altura: d.caixa.altura, letra: letra() }
    await prova.foto('6-letra-grande')
    await prova.eventos([
      { type: 'keyDown', keyCode: 'z', modifiers: ['control'] },
      { type: 'keyUp', keyCode: 'z', modifiers: ['control'] },
    ])
    await ate(async () => ((await docT()).escala ?? 1) === 1, 20)
    const v = await docT()
    r.desfez = { escala: v.escala ?? 1, largura: v.caixa.largura, letra: letra() }
    for (let i = 0; i < 3 && !noT().classList.contains('selected'); i++) await clique(centro(noT().querySelector('.bloco-md')))
    // longe do meio da borda: la fica a bolinha que clona
    const linha = noT().querySelector('.react-flow__resize-control.line.right').getBoundingClientRect()
    await arrastar({ x: Math.round(linha.left + linha.width / 2), y: Math.round(linha.top + linha.height * 0.2) }, 120, 0)
    await espera(300)
    const l = await docT()
    r.borda = { escala: l.escala ?? 1, largura: l.caixa.largura, altura: l.caixa.altura, letra: letra() }
  })

  await passo('7 letra pelos cantos da esquerda', async () => {
    const posE = naLousa({ x: pane.left + pane.width * 0.62, y: pane.top + pane.height * 0.78 })
    await lousa.blocos.aplicar([
      { op: 'criar', bloco: { id: 'b_esq', tipo: 'texto', texto: 'teste', tamanho: 'm', z: 70, rev: 0, origem: { de: 'usuario' },
        caixa: { x: posE.x, y: posE.y, largura: 400, altura: 100 } } },
    ])
    const noE = () => q('.react-flow__node-bloco[data-id="b_esq"]')
    const docE = async () => (await lousa.blocos.listar()).doc.blocos.find((b) => b.id === 'b_esq')
    const letraE = () => parseFloat(getComputedStyle(noE().querySelector('.bloco-livre')).fontSize)
    await ate(() => !!noE(), 30)
    r.esquerda = []
    for (const [canto, dx, dy] of [['top.left', -120, -30], ['bottom.left', -120, 30], ['top.left', 80, 20]]) {
      await clique(vazio())
      for (let i = 0; i < 3 && !noE().classList.contains('selected'); i++) await clique(centro(noE().querySelector('.bloco-md')))
      const antes = await docE()
      const letraAntes = letraE()
      const alca = noE().querySelector(`.react-flow__resize-control.handle.${canto}`)
      if (!alca) throw new Error(`sem alca ${canto}; selecionado=${noE().classList.contains('selected')}; no ponto: ${document.elementFromPoint(centro(noE()).x, centro(noE()).y)?.className}`)
      await arrastar(centro(alca), dx, dy)
      await espera(500)
      const d = await docE()
      r.esquerda.push({ canto, dx, larguraAntes: antes.caixa.largura, escalaAntes: antes.escala ?? 1, letraAntes,
        largura: d.caixa.largura, altura: d.caixa.altura, escala: d.escala ?? 1, letra: letraE() })
    }
    await prova.foto('7-esquerda')
  })

  const perto = (v, alvo) => Math.abs(v - alvo) <= 4
  r.ok =
    r.erros.length === 0 && r.selecionouNoPrimeiro && r.primeiroNaoEdita && r.segundoEdita &&
    r.moldura >= 4 && perto(r.molduraMoveu.dx, 60 / k) && perto(r.molduraMoveu.dy, 40 / k) &&
    r.desmarcou && perto(r.textoMoveu.dx, -50 / k) && perto(r.textoMoveu.dy, 30 / k) && r.naoEditouAoArrastar &&
    r.cursorBloco === 'grab' && r.cursorTexto === 'text' && r.canto >= 10 && r.bordas === 4 &&
    r.cresceu.l > 20 && r.cresceu.a > 15 &&
    !!r.clone && r.clone.tipo === 'sticky' && r.clone.cor === 'amarelo' && r.clone.texto === '' && r.clone.dx > 0 && r.clone.dy === 0 &&
    r.clone.mesmoTamanho && r.cloneLigado === 1 && r.cloneEditando && r.focoNoClone &&
    // canto: escala = largura nova / 280, altura na mesma proporcao, letra 28 * escala
    !!r.letraCanto && r.letraCanto.escala > 1.3 && Math.abs(r.letraCanto.escala - r.letraCanto.largura / 280) < 0.01 &&
    Math.abs(r.letraCanto.altura / r.letraCanto.largura - 80 / 280) < 0.02 && Math.abs(r.letraCanto.letra - 28 * r.letraCanto.escala) < 0.6 &&
    r.letraAntes === 28 && r.desfez.escala === 1 && r.desfez.largura === 280 && r.desfez.letra === 28 &&
    r.borda.escala === 1 && r.borda.largura > 300 && r.borda.altura === 80 && r.borda.letra === 28 &&
    // 7. cantos da esquerda: a letra cresce quando a caixa cresce e diminui quando ela diminui, na proporcao da largura
    r.esquerda?.length === 3 && r.esquerda.every((e) => e.largura !== e.larguraAntes &&
      Math.sign(e.escala - e.escalaAntes) === Math.sign(e.largura - e.larguraAntes) &&
      Math.sign(e.letra - e.letraAntes) === Math.sign(e.largura - e.larguraAntes) &&
      Math.abs(e.escala - (e.escalaAntes * e.largura) / e.larguraAntes) < 0.01)
  return r
})()
