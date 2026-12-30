// estado: casa
// opcoes: escuro
// Fatia 55, com mouse e teclado de verdade: esconder os cards aos poucos (um clique e dois), a seta solta no vazio que
// pergunta "forma ou bloco de notas", o titulo e o contorno do frame, e mudar todas as setas e contornos de uma vez.
;(async () => {
  const { espera } = prova
  const r = {}
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const ate = async (f, vezes = 30) => {
    for (let i = 0; i < vezes; i++) {
      if (await f()) return true
      await espera(100)
    }
    return false
  }
  const doc = async () => (await window.lousa.blocos.listar()).doc
  const bloco = async (id) => (await doc()).blocos.find((b) => b.id === id)
  const no = (id) => q(`.react-flow__node[data-id="${id}"]`)
  const usuario = { de: 'usuario' }
  const criar = (id, extra, x, y, largura = 110, altura = 50) => ({ op: 'criar', bloco: { id, z: 1, rev: 0, origem: usuario, caixa: { x, y, largura, altura }, ...extra } })
  const forma = (id, x, y) => criar(id, { tipo: 'forma', forma: 'arredondado', cor: 'azul', borda: 'azul', texto: id }, x, y)
  const liga = (de, para) => ({ op: 'ligar', conector: { id: `${de}-${para}`, de: { tipo: 'bloco', id: de }, para: { tipo: 'bloco', id: para }, cor: 'cinza', estilo: 'curvo', traco: 'cheio', setas: 'fim', origem: usuario } })
  const centro = (el) => { const c = el.getBoundingClientRect(); return { x: Math.round(c.left + c.width / 2), y: Math.round(c.top + c.height / 2) } }
  const naTela = (x, y) => {
    const [, tx, ty, k] = q('.react-flow__viewport').style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/).map(Number)
    const base = q('.react-flow').getBoundingClientRect()
    return { x: Math.round(base.left + tx + x * k), y: Math.round(base.top + ty + y * k) }
  }
  const aperta = (p, clickCount = 1) => [{ type: 'mouseDown', ...p, button: 'left', clickCount }, { type: 'mouseUp', ...p, button: 'left', clickCount }]
  const clicar = async (p) => { await prova.eventos([{ type: 'mouseMove', ...p }, ...aperta(p)]); await espera(350) }
  const dois = async (p) => { await prova.eventos([{ type: 'mouseMove', ...p }, ...aperta(p), ...aperta(p, 2)]); await espera(400) }
  const tecla = async (keyCode, modifiers = []) => { await prova.eventos([{ type: 'keyDown', keyCode, modifiers }, { type: 'keyUp', keyCode, modifiers }]); await espera(300) }
  const digitar = async (t) => { for (const k of t) await prova.eventos([{ type: 'keyDown', keyCode: k }, { type: 'char', keyCode: k }, { type: 'keyUp', keyCode: k }]); await espera(200) }
  const puxar = async (a, b) => {
    await prova.eventos([{ type: 'mouseMove', ...a }, { type: 'mouseDown', ...a, button: 'left', clickCount: 1 }])
    for (let i = 1; i <= 8; i++) await prova.eventos([{ type: 'mouseMove', x: Math.round(a.x + ((b.x - a.x) * i) / 8), y: Math.round(a.y + ((b.y - a.y) * i) / 8), button: 'left', modifiers: ['leftButtonDown'] }])
    await prova.eventos([{ type: 'mouseUp', ...b, button: 'left', clickCount: 1 }])
    await espera(400)
  }
  const bolinha = (id, lado) => no(id).querySelector(`.bolinha-bloco[data-handleid="conector-${lado}"]`)
  const FLUXO = ['cerimonia', 'jira', 'backlog', 'construcao', 'homologacao', 'erro', 'requisito']
  const somem = () => FLUXO.filter((id) => !no(id)).join(' ')
  const abrir = async (menu) => { q(`.barra-selecao [data-menu="${menu}"] .barra-controle`).click(); return ate(() => !!q(`[data-menu="${menu}"] .barra-painel`), 10) }
  const opcao = async (grupo, nome) => { [...q(`.barra-painel [aria-label="${grupo}"]`).querySelectorAll('button')].find((b) => b.title === nome).click(); await espera(300) }
  try {
    await ate(() => !!q('[data-quadro="t1"]'), 80)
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
    await window.lousa.blocos.aplicar([
      forma('cerimonia', 60, 540), forma('jira', 210, 540), forma('backlog', 360, 540), forma('construcao', 510, 540), forma('homologacao', 660, 540), forma('erro', 660, 640), forma('requisito', 60, 640),
      liga('cerimonia', 'jira'), liga('jira', 'backlog'), liga('backlog', 'construcao'), liga('construcao', 'homologacao'), liga('homologacao', 'erro'), liga('erro', 'cerimonia'), liga('cerimonia', 'requisito'),
    ])
    await ate(() => FLUXO.every((id) => no(id)))
    await espera(400)
    const ramo = () => no('backlog').querySelector('.bloco-ramo')

    // 1. um clique: so o que esta a frente; cada clique solta um; dois cliques escondem tudo; Ctrl+Z volta
    await clicar(centro(ramo()))
    r.umClique = await ate(() => somem() === 'construcao homologacao erro') && ramo().textContent === '+3'
    r.dica = ramo().title
    await prova.foto('1-frente')
    await clicar(centro(ramo()))
    r.soltaUm = await ate(() => somem() === 'homologacao erro') && ramo().textContent === '+2'
    await prova.foto('2-solta-um')
    await dois(centro(ramo()))
    r.doisCliques = await ate(() => somem() === FLUXO.filter((x) => x !== 'backlog').join(' ')) && ramo().textContent === '+6'
    await prova.foto('3-tudo')
    await tecla('Z', ['control'])
    r.umCtrlZ = await ate(() => somem() === 'homologacao erro')
    await clicar(centro(ramo()))
    await clicar(centro(ramo()))
    r.abriu = await ate(() => somem() === '') && !(await bloco('backlog')).recolhido

    // 2. frame e texto: a seta solta no vazio fica, e o menu pergunta
    await window.lousa.blocos.aplicar([
      criar('f', { tipo: 'frame', titulo: '', cor: 'cinza' }, 840, 560, 180, 100),
      criar('t', { tipo: 'texto', texto: 'Microsserviço', tamanho: 'm' }, 840, 700, 150, 40),
    ])
    await ate(() => no('f') && no('t'))
    await espera(300)
    r.semTitulo = getComputedStyle(no('f').querySelector('.bloco-frame-titulo span')).visibility === 'hidden'
    const conta = async () => { const d = await doc(); return [d.blocos.length, d.conectores.length] }
    const antes = await conta()
    await puxar(centro(bolinha('f', 'direita')), naTela(1120, 610))
    r.menuPergunta = await ate(() => !!q('.menu-ponta-solta')) && todos('.menu-ponta-solta button').map((b) => b.textContent.trim()).join('|')
    await prova.foto('4-pergunta')
    await tecla('Escape')
    const solta = (await doc()).conectores.at(-1)
    r.ficouSolta = !q('.menu-ponta-solta') && solta.para.tipo === 'livre' && solta.de.id === 'f' && (await conta()).join() === [antes[0], antes[1] + 1].join()
    await puxar(centro(bolinha('t', 'direita')), naTela(1130, 730))
    await ate(() => !!q('.menu-ponta-solta'))
    await clicar(centro(todos('.menu-ponta-solta button')[0]))
    r.escreveNaForma = await ate(() => document.activeElement?.tagName === 'TEXTAREA')
    await digitar('nova')
    await tecla('Escape')
    const d2 = await doc()
    const nova = d2.blocos.at(-1)
    r.formaNaPonta = nova.tipo === 'forma' && nova.texto === 'nova' && d2.conectores.some((c) => c.de.id === 't' && c.para.id === nova.id)
    await prova.foto('5-forma')

    // 3. frame: a barra nao cobre o titulo; escreve, apaga e some; contorno
    const borda = () => { const c = no('f').getBoundingClientRect(); return { x: Math.round(c.left + 30), y: Math.round(c.bottom - 3) } }
    await clicar(borda())
    await ate(() => !!q('.barra-selecao'))
    await espera(200)
    const titulo = () => no('f').querySelector('.bloco-frame-titulo span')
    const livreEm = (el) => { const p = centro(el); return el.contains(document.elementFromPoint(p.x, p.y)) }
    r.convite = getComputedStyle(titulo()).visibility === 'visible' && titulo().textContent === 'Dar um título'
    r.barraNaoCobre = q('.barra-selecao').getBoundingClientRect().bottom <= titulo().getBoundingClientRect().top && livreEm(titulo())
    await prova.foto('6-frame-escolhido')
    await clicar(centro(titulo()))
    r.campoDoTitulo = await ate(() => document.activeElement?.classList.contains('bloco-frame-campo'))
    await digitar('sprint')
    await prova.foto('7-escrevendo')
    await tecla('Enter')
    r.tituloGravou = await ate(async () => (await bloco('f')).titulo === 'sprint') && titulo().textContent === 'sprint'
    await clicar(centro(titulo()))
    await ate(() => document.activeElement?.classList.contains('bloco-frame-campo'))
    await tecla('Backspace')
    await tecla('Enter')
    r.tituloSumiu = await ate(async () => (await bloco('f')).titulo === '')
    await abrir('contorno')
    await opcao('Traço do contorno', 'Cheio')
    await opcao('Espessura do contorno', 'Grossa')
    await prova.foto('8-contorno')
    const moldura = getComputedStyle(no('f').querySelector('.bloco-frame'))
    r.contorno = moldura.borderTopStyle === 'solid' && parseFloat(moldura.borderTopWidth) >= 3

    // 4. tudo de uma vez: setas (com a solta) e contorno; um Ctrl+Z por mudanca
    await tecla('Escape')
    await clicar(naTela(250, 780))
    await tecla('A', ['control'])
    await ate(() => !!q('.barra-selecao [data-menu="setas"]'))
    await abrir('setas')
    r.painelSetas = q('.barra-painel-titulo').textContent
    r.painelInteiro = q('.barra-painel').scrollWidth <= q('.barra-painel').clientWidth
    await opcao('Estilo', 'Cotovelo')
    await opcao('Espessura', 'Grossa')
    await opcao('Cor', 'Roxo')
    await prova.foto('9-todas-as-setas')
    const s = (await doc()).conectores
    r.setasEmMassa = s.length > 8 && s.every((c) => c.estilo === 'cotovelo' && c.espessura === 'grossa' && c.cor === 'roxo')
    await tecla('Escape')
    await abrir('contorno')
    await opcao('Traço do contorno', 'Pontilhado')
    const b4 = (await doc()).blocos.filter((b) => b.tipo === 'forma' || b.tipo === 'frame')
    r.contornoEmMassa = b4.every((b) => b.bordaTraco === 'pontilhado')
    await prova.foto('10-contornos')
    const barra = q('.barra-selecao').getBoundingClientRect()
    r.barraNaTela = barra.left >= 0 && barra.right <= innerWidth && barra.top >= 0
    r.larguraBarra = Math.round(barra.width)
    r.semErro = !q('.lousa-erro')
    r.ok = ['umClique', 'soltaUm', 'doisCliques', 'umCtrlZ', 'abriu', 'semTitulo', 'ficouSolta', 'escreveNaForma', 'formaNaPonta', 'convite', 'barraNaoCobre', 'campoDoTitulo', 'tituloGravou', 'tituloSumiu', 'contorno', 'painelInteiro', 'setasEmMassa', 'contornoEmMassa', 'barraNaTela', 'semErro'].every((c) => r[c] === true)
      && r.menuPergunta === 'Forma|Bloco de notas|Deixar a seta solta'
  } catch (erro) {
    r.quebrou = String(erro?.stack ?? erro).slice(0, 600)
    r.ok = false
    await prova.foto('99-quebrou')
  }
  return r
})()
