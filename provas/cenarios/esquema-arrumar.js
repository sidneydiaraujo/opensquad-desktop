// estado: casa
// opcoes: escuro
// Fatia 53, segunda parte, com mouse e teclado de verdade: letra que cabe, etiqueta, grupo, trava, pontas, seta repetida,
// pincel, ramo recolhido, busca, imagem do frame (area de transferencia e arquivo) e apresentacao.
;(async () => {
  const { espera } = prova
  const r = {}
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const ate = async (f, vezes = 40) => {
    for (let i = 0; i < vezes; i++) {
      if (await f()) return true
      await espera(150)
    }
    return false
  }
  const doc = async () => (await window.lousa.blocos.listar()).doc
  const bloco = async (id) => (await doc()).blocos.find((b) => b.id === id)
  const usuario = { de: 'usuario' }
  const cx = (x, y, largura = 130, altura = 90) => ({ x, y, largura, altura })
  const criar = (id, extra, caixa) => ({ op: 'criar', bloco: { id, z: 1, rev: 0, origem: usuario, caixa, ...extra } })
  const forma = (id, tipo, caixa, texto = tipo) => criar(id, { tipo: 'forma', forma: tipo, borda: 'azul', cor: 'azul', texto }, caixa)
  const centro = (el) => { const c = el.getBoundingClientRect(); return { x: Math.round(c.left + c.width / 2), y: Math.round(c.top + c.height / 2) } }
  const botao = { button: 'left', clickCount: 1 }
  const mouse = (type, p, extra = {}) => prova.eventos([{ type, x: p.x, y: p.y, ...extra }])
  const clicar = async (p, modifiers = []) => {
    await prova.eventos([{ type: 'mouseMove', ...p }, { type: 'mouseDown', ...p, ...botao, modifiers }, { type: 'mouseUp', ...p, ...botao, modifiers }])
    await espera(300)
  }
  const tecla = async (keyCode, modifiers = []) => { await prova.eventos([{ type: 'keyDown', keyCode, modifiers }, { type: 'keyUp', keyCode, modifiers }]); await espera(350) }
  const no = (id) => q(`.react-flow__node[data-id="${id}"]`)
  const daBarra = (titulo) => q(`.barra-selecao [title^="${titulo}"]`)
  const digitar = async (texto) => { for (const k of texto) await prova.eventos([{ type: 'keyDown', keyCode: k }, { type: 'char', keyCode: k }, { type: 'keyUp', keyCode: k }]) }
  const setas = async () => (await doc()).conectores
  const doMenu = async (menu, titulo) => { q(`.barra-selecao [data-menu="${menu}"] .barra-controle`).click(); await ate(() => !!q(`[data-menu="${menu}"] .barra-menu`), 10); await espera(150); const b = todos(`[data-menu="${menu}"] .barra-menu button`).find((x) => x.title.startsWith(titulo)); b.click(); await espera(350) }
  const arrastar = async (de, para) => {
    await mouse('mouseMove', de)
    await mouse('mouseDown', de, botao)
    for (let i = 1; i <= 8; i++) { await mouse('mouseMove', { x: Math.round(de.x + ((para.x - de.x) * i) / 8), y: Math.round(de.y + ((para.y - de.y) * i) / 8) }, { button: 'left' }); await espera(50) }
    await mouse('mouseUp', para, botao)
    await espera(700)
  }
  const seta = (id, de, para, extra = {}) => ({ op: 'ligar', conector: { id, de: { tipo: 'bloco', id: de }, para: { tipo: 'bloco', id: para }, cor: 'cinza', estilo: 'curvo', traco: 'cheio', setas: 'fim', origem: usuario, ...extra } })
  const letraNaTela = (id) => Math.round(parseFloat(getComputedStyle(no(id).querySelector('.bloco-texto')).fontSize))
  // escolhe varios: clique no primeiro, Ctrl+clique nos outros
  const escolher = async (...ids) => {
    await tecla('Escape')
    await clicar(vazio())
    await clicar(centro(no(ids[0])))
    await prova.eventos([{ type: 'keyDown', keyCode: 'Control', modifiers: ['control'] }])
    for (const id of ids.slice(1)) await clicar(centro(no(id)), ['control'])
    await prova.eventos([{ type: 'keyUp', keyCode: 'Control' }])
    return ate(() => !!q('.barra-selecao'), 10)
  }
  const vazio = () => { const f = q('.react-flow').getBoundingClientRect(); return { x: Math.round(f.left + 260), y: Math.round(f.top + 90) } }
  try {
    await ate(() => !!q('[data-quadro="t1"]'))
    await espera(500)
    if (prova.dados.opcoes.includes('escuro')) {
      const b = (texto) => todos('button, [role="radio"]').find((x) => x.textContent.trim() === texto)
      q('[aria-label="Contas e configurações"]').click()
      await ate(() => !!b('Aparência'))
      b('Aparência').click()
      await ate(() => !!b('Escuro'))
      b('Escuro').click()
      await espera(400)
      await tecla('Escape')
    }

    const y0 = 560
    await window.lousa.blocos.aplicar([
      criar('fr', { tipo: 'frame', titulo: 'Entrega', cor: 'azul', z: 0 }, cx(-340, y0, 640, 330)),
      forma('a', 'arredondado', cx(-310, y0 + 40, 150, 70), 'Pedido'),
      forma('b', 'losango', cx(-90, y0 + 25, 170, 100), 'Pago?'),
      criar('c', { tipo: 'sticky', cor: 'amarelo', texto: 'Conferir banco' }, cx(130, y0 + 30, 140, 110)),
      criar('t', { tipo: 'texto', tamanho: 'm', texto: '**Resumo**\n\n- um\n- dois' }, cx(-310, y0 + 170, 240, 130)),
      forma('d', 'retangulo', cx(0, y0 + 190, 110, 60), 'Um texto comprido demais para caber nesta forma pequena'),
      criar('f2', { tipo: 'frame', titulo: 'Depois', cor: 'rosa', z: 0 }, cx(360, y0, 340, 330)),
      forma('x', 'elipse', cx(400, y0 + 60, 140, 80), 'Fim'),
      seta('ab', 'a', 'b'), seta('bc', 'b', 'c', { rotulo: 'sim' }),
    ])
    await ate(() => !!no('x'))
    await espera(500)

    const inteira = () => { const b = q('.barra-selecao').getBoundingClientRect(); return b.left >= q('.barra-ferramentas').getBoundingClientRect().right && b.right <= innerWidth }
    await escolher('a')
    r.barraNaTela = inteira()
    // 1. letra que cabe
    await escolher('d')
    daBarra('Encolher a letra').click()
    r.cabe = await ate(() => { const el = no('d').querySelector('.bloco-texto'); return letraNaTela('d') < 14 && letraNaTela('d') >= 8 && el.scrollHeight <= el.clientHeight + 2 }, 15)
    r.auto = q('.barra-letra-px').textContent === 'auto'
    r.letraDoD = letraNaTela('d')

    // 2. etiqueta
    await doMenu('etiqueta', 'Dúvida')
    r.etiqueta = no('d').querySelector('.bloco-ficha')?.textContent === 'Dúvida'

    // 3. grupo: anda junto; dois cliques entram
    await escolher('a', 'c')
    await tecla('G', ['control'])
    r.agrupou = !!(await bloco('a')).grupo && (await bloco('a')).grupo === (await bloco('c')).grupo
    await tecla('Escape')
    await clicar(vazio())
    await clicar(centro(no('a')))
    r.escolheGrupo = no('c').classList.contains('selected')
    const [xa, xc] = [(await bloco('a')).caixa, (await bloco('c')).caixa]
    const de = centro(no('a'))
    await arrastar(de, { x: de.x, y: de.y + 30 })
    const [ya, yc] = [(await bloco('a')).caixa, (await bloco('c')).caixa]
    r.andouJunto = ya.y !== xa.y && ya.y - xa.y === yc.y - xc.y && ya.x - xa.x === yc.x - xc.x
    await tecla('Z', ['control'])
    await clicar(vazio())
    const ca = centro(no('a'))
    await prova.eventos([{ type: 'mouseMove', ...ca }, { type: 'mouseDown', ...ca, ...botao }, { type: 'mouseUp', ...ca, ...botao }, { type: 'mouseDown', ...ca, button: 'left', clickCount: 2 }, { type: 'mouseUp', ...ca, button: 'left', clickCount: 2 }])
    await espera(400)
    r.entrouNoGrupo = no('a').classList.contains('selected') && !no('c').classList.contains('selected') && document.activeElement?.tagName !== 'TEXTAREA'
    await tecla('Escape')

    // 4. travar: nao arrasta, nao apaga; clique mostra "Travado" e destrava
    await clicar(vazio())
    await escolher('b')
    await tecla('L', ['control', 'shift'])
    r.travou = (await bloco('b')).travado === true && !!no('b').querySelector('.bloco-tranca')
    const cb = (await bloco('b')).caixa
    const pb = centro(no('b'))
    await arrastar(pb, { x: pb.x + 60, y: pb.y + 40 })
    r.naoAndou = JSON.stringify((await bloco('b')).caixa) === JSON.stringify(cb)
    await tecla('Escape')
    await clicar(vazio())
    await clicar(centro(no('b')))
    r.barraTravada = await ate(() => !!q('.barra-travado'), 10)
    await tecla('Delete')
    r.naoApagou = !!(await bloco('b'))
    await prova.foto('1-travado')
    daBarra('Destravar').click()
    await espera(400)
    r.destravou = !(await bloco('b')).travado

    // 5. pontas e inverter pelo menu da seta
    const cliqueNaSeta = async (id) => { const p = q(`.react-flow__edge[data-id="${id}"] path.react-flow__edge-path`); const m = p.getPointAtLength(p.getTotalLength() * 0.3); const t = new DOMPoint(m.x, m.y).matrixTransform(p.getScreenCTM()); await clicar({ x: Math.round(t.x), y: Math.round(t.y) }); return ate(() => !!q('.menu-conector'), 10) }
    await clicar(vazio())
    r.menuSeta = await cliqueNaSeta('ab')
    const naSeta = async (grupo, nome) => { q(`.menu-conector [role="group"][aria-label="${grupo}"] button[title="${nome}"]`).click(); await espera(300) }
    await naSeta('Começo', 'Bolinha')
    await naSeta('Fim', 'Losango')
    await prova.foto('2-pontas')
    const k = async (id) => (await setas()).find((c) => c.id === id)
    r.pontas = (await k('ab')).setas === 'ambas' && (await k('ab')).pontaDe === 'bola' && (await k('ab')).pontaPara === 'losango'
    todos('.menu-conector button').find((b) => b.textContent.includes('Inverter')).click()
    await espera(300)
    r.inverteu = (await k('ab')).pontaDe === 'losango' && (await k('ab')).pontaPara === 'bola'
    await tecla('Escape')
    await clicar(vazio())

    // 6. seta repetida: avisa e oferece a dupla
    const quantas = (await setas()).length
    const puxar = async (a, b) => { await mouse('mouseMove', centro(no(a))); await espera(150); await arrastar(centro(no(a).querySelector('[data-handleid="conector-baixo"]')), centro(no(b))) }
    await puxar('c', 'b')
    r.avisou = await ate(() => !!q('.escolha-aviso'), 10)
    r.frase = q('.escolha-aviso span')?.textContent
    await prova.foto('3-repetida')
    todos('.escolha-aviso button').find((b) => b.textContent === 'Virar seta dupla').click()
    await espera(400)
    r.virouDupla = (await k('bc')).setas === 'ambas' && (await setas()).length === quantas

    // 7. pincel
    await clicar(vazio())
    await escolher('c')
    await tecla('G', ['control', 'shift'])
    r.desagrupou = !(await bloco('a')).grupo
    await tecla('Escape')
    await clicar(vazio())
    await escolher('c')
    await doMenu('mais', 'Pincel de visual')
    await clicar(centro(no('a')))
    r.pincel = (await bloco('a')).cor === 'amarelo' && (await bloco('a')).texto === 'Pedido'
    await tecla('Escape')
    r.largouPincel = !document.documentElement.dataset.pincel

    // 8. recolher o ramo do "a": b e c somem da tela, nao do documento
    await clicar(vazio())
    await mouse('mouseMove', centro(no('a')))
    await espera(200)
    await clicar(centro(no('a').querySelector('.bloco-ramo')))
    await espera(400)
    r.recolheu = !no('b') && !no('c') && !!(await bloco('b')) && no('a').querySelector('.bloco-ramo').textContent === '+2'
    await prova.foto('4-recolhido')

    // 9. a busca abre o ramo e leva ate o bloco
    await clicar(vazio())
    await tecla('F', ['control'])
    await ate(() => document.activeElement?.closest('.busca-lousa'), 10)
    await digitar('banco')
    r.busca = await ate(() => !!no('c') && q('.busca-lousa output').textContent === '1 de 1', 15)
    await espera(700)
    await prova.foto('5-busca')
    await tecla('Escape')
    await espera(400)
    r.buscaEscolheu = !q('.busca-lousa') && no('c').classList.contains('selected')

    // 10. imagem do frame: copiar chega na area de transferencia; baixar grava o PNG
    await window.lousa.app.copiar('texto antes')
    todos('.react-flow__controls-fitview, [aria-label*="Ver tudo"], [title*="Ver tudo"]')[0]?.click()
    await espera(700)
    await tecla('Escape')
    await clicar(vazio())
    await clicar(centro(no('fr').querySelector('.bloco-frame-titulo')))
    await ate(() => !!daBarra('Copiar ou baixar'), 10)
    await prova.foto('6-barra-frame')
    daBarra('Copiar ou baixar').click()
    r.previa = await ate(() => (q('.imagem-previa canvas')?.width ?? 0) > 1000, 15)
    await prova.foto('7-imagem')
    todos('.janela-esquema button').find((b) => b.textContent === 'Baixar').click()
    await espera(900)
    todos('.janela-esquema button').find((b) => b.textContent === 'Copiar').click()
    r.copiou = await ate(() => window.lousa.app.temImagem(), 20)
    await espera(400)

    // 11. apresentar: a lousa toma a janela, so o frame da vez aparece; Esc devolve a vista
    const vista = q('.react-flow__viewport').style.transform
    daBarra('Apresentar').click()
    r.palco = await ate(() => q('.palco-lousa span')?.textContent === '1 de 2', 10)
    await espera(900)
    await prova.foto('8-palco')
    await tecla('Right')
    r.passou = q('.palco-lousa span').textContent === '2 de 2' && q('.palco-lousa strong').textContent === 'Depois'
    await espera(700)
    await prova.foto('9-palco-2')
    await tecla('Escape')
    await espera(500)
    r.voltouVista = !q('.palco-lousa') && q('.react-flow__viewport').style.transform === vista
    r.semErro = !q('.lousa-erro')
    r.ok = ['cabe', 'auto', 'etiqueta', 'agrupou', 'escolheGrupo', 'andouJunto', 'entrouNoGrupo', 'travou', 'naoAndou', 'barraTravada', 'naoApagou', 'destravou', 'menuSeta', 'pontas', 'inverteu', 'avisou', 'virouDupla', 'desagrupou', 'barraNaTela', 'pincel', 'largouPincel', 'recolheu', 'busca', 'buscaEscolheu', 'previa', 'copiou', 'palco', 'passou', 'voltouVista', 'semErro'].every((c) => r[c] === true)
  } catch (erro) {
    r.quebrou = String(erro?.stack ?? erro).slice(0, 600)
    r.ok = false
    await prova.foto('9-quebrou')
  }
  return r
})()
