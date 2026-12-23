// estado: casa
// T43.2 (F18b2): escolher a forma antes de desenhar. Documento de blocos vazio, terminais t1 e t2:
// 1. clicar em "forma" na barra da esquerda NAO arma: abre, a direita do botao, a caixa com as 16 formas (retangulo,
//    arredondado, elipse, losango, cilindro, hexagono, paralelogramo e as 9 da Fatia 52), sem camada de desenho e sem o botao aceso;
// 2. escolher a elipse fecha a caixa, arma a ferramenta (botao aceso, camada de desenho) e o botao passa a mostrar a
//    elipse;
// 3. desenhar arrastando cria um bloco `forma` com `forma` elipse, na caixa desenhada, e a ferramenta volta ao modo;
//    o botao segue mostrando a elipse;
// 4. a caixa reaberta marca a elipse (ultima usada); Esc com ela aberta fecha sem armar nada; clicar fora tambem;
// 5. o clique no botao com a caixa aberta fecha (nao reabre).
// Fotos: 1-caixa, 2-elipse.
;(async () => {
  const { espera } = prova
  const r = { erros: [] }
  const lousa = window.lousa
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const ate = async (condicao, vezes = 40) => {
    for (let i = 0; i < vezes && !(await condicao()); i++) await espera(250)
    return !!(await condicao())
  }
  const passo = async (nome, corpo) => {
    try {
      await corpo()
    } catch (e) {
      r.erros.push(`${nome}: ${String((e && e.stack) || e)}`)
    }
  }
  const blocos = async () => (await lousa.blocos.listar()).doc.blocos
  const botao = () => q('.barra-ferramentas-botao[data-ferramenta="forma"]')
  const caixa = (el) => el.getBoundingClientRect()
  const esc = () => prova.eventos([{ type: 'keyDown', keyCode: 'Escape' }, { type: 'keyUp', keyCode: 'Escape' }])
  const solto = (p) => ({ type: 'mouseUp', ...p, button: 'left', clickCount: 1 })
  const apertar = (p) => ({ type: 'mouseDown', ...p, button: 'left', clickCount: 1 })
  const mover = (p) => ({ type: 'mouseMove', ...p, button: 'left', modifiers: ['leftButtonDown'] })

  await ate(() => !!q('[data-quadro="t1"]'), 60)
  await espera(1200)

  const pane = caixa(q('.react-flow__pane'))
  // abaixo dos terminais t1/t2 (bloco fica sempre atras de terminal) e a direita da gaveta aberta
  const fimDaGaveta = q('aside.gaveta:not([hidden])')?.getBoundingClientRect().right ?? 0
  // abaixo do quadro mais baixo de fato (F19): em cima de um terminal, o bloco novo vai para outro lugar livre
  const fundoDosQuadros = Math.max(0, ...[...document.querySelectorAll('.react-flow__node-quadro')].map((n) => n.getBoundingClientRect().bottom))
  const base = { x: Math.round(Math.max(pane.left + pane.width * 0.3, fimDaGaveta + 200)), y: Math.round(Math.max(pane.top + pane.height * 0.47, fundoDosQuadros + 30)) }
  const [, tx, ty, k] = q('.react-flow__viewport').style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/).map(Number)
  const naLousa = (p) => ({ x: (p.x - pane.left - tx) / k, y: (p.y - pane.top - ty) / k })

  await passo('1 abre a caixa', async () => {
    r.semFormaAntes = botao().dataset.formaAtual === undefined
    botao().click()
    r.abriu = await ate(() => !!q('.escolha-forma'), 10)
    r.formas = todos('.escolha-forma-item').map((b) => b.dataset.forma).join()
    r.naoArmou = !q('.camada-desenho') && !botao().classList.contains('ativa')
    r.expandido = botao().getAttribute('aria-expanded')
    r.marcadas = todos('.escolha-forma-item.atual').length
    const c = caixa(q('.escolha-forma'))
    const b = caixa(botao())
    r.aDireita = c.left > b.right && c.top < b.bottom && c.bottom > b.top
    r.colunas = new Set(todos('.escolha-forma-item').map((i) => Math.round(caixa(i).left))).size
    r.desenhos = todos('.escolha-forma-item svg path').length
    await prova.foto('1-caixa')
  })

  await passo('2 escolhe a elipse', async () => {
    q('.escolha-forma-item[data-forma="elipse"]').click()
    r.fechou = await ate(() => !q('.escolha-forma'), 10)
    r.armou = await ate(() => !!q('.camada-desenho'), 10) && botao().classList.contains('ativa')
    r.botaoMostra = botao().dataset.formaAtual
  })

  await passo('3 desenha', async () => {
    const de = { x: base.x, y: base.y }
    const fim = { x: base.x + 260, y: base.y + 140 }
    const antes = (await blocos()).length
    await prova.eventos([{ type: 'mouseMove', ...de }, apertar(de)])
    await espera(80)
    for (let i = 1; i <= 4; i++) await prova.eventos([mover({ x: de.x + ((fim.x - de.x) * i) / 4, y: de.y + ((fim.y - de.y) * i) / 4 })])
    await prova.eventos([mover(fim), solto(fim)])
    await ate(async () => (await blocos()).length > antes, 20)
    const novo = (await blocos()).at(-1)
    r.bloco = { tipo: novo?.tipo, forma: novo?.forma }
    const a = naLousa(de)
    const b = naLousa(fim)
    const c = novo?.caixa
    r.erroCaixa = c ? Math.round(Math.max(Math.abs(c.x - a.x), Math.abs(c.y - a.y), Math.abs(c.largura - (b.x - a.x)), Math.abs(c.altura - (b.y - a.y)))) : -1
    await espera(300)
    r.desarmou = !q('.camada-desenho') && !botao().classList.contains('ativa')
    r.botaoDepois = botao().dataset.formaAtual
    await esc()
    await espera(300)
    await prova.foto('2-elipse')
  })

  await passo('4 Esc e clique fora nao armam', async () => {
    const antes = (await blocos()).length
    botao().click()
    r.reabriu = await ate(() => !!q('.escolha-forma'), 10)
    r.elipseMarcada = todos('.escolha-forma-item.atual').map((b) => b.dataset.forma).join()
    await esc()
    r.escFecha = await ate(() => !q('.escolha-forma'), 10)
    await espera(200)
    r.escNaoArma = !q('.camada-desenho') && !botao().classList.contains('ativa')
    // clique fora
    botao().click()
    await ate(() => !!q('.escolha-forma'), 10)
    const fora = { x: base.x + 300, y: base.y + 220 }
    await prova.eventos([{ type: 'mouseMove', ...fora }, apertar(fora), solto(fora)])
    r.foraFecha = await ate(() => !q('.escolha-forma'), 10)
    await espera(200)
    r.foraNaoArma = !q('.camada-desenho') && !botao().classList.contains('ativa')
    // clicar no botao com a caixa aberta fecha, nao reabre
    botao().click()
    await ate(() => !!q('.escolha-forma'), 10)
    const b = caixa(botao())
    const sobre = { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }
    await prova.eventos([{ type: 'mouseMove', ...sobre }, apertar(sobre), solto(sobre)])
    await espera(400)
    r.botaoFecha = !q('.escolha-forma')
    r.nadaCriado = (await blocos()).length === antes
    r.botaoSegue = botao().dataset.formaAtual
  })

  const todosOs = await blocos()
  if (todosOs.length) await lousa.blocos.aplicar([{ op: 'remover', ids: todosOs.map((b) => b.id) }])

  r.ok =
    r.erros.length === 0 &&
    r.semFormaAntes && r.abriu && r.formas === 'retangulo,arredondado,elipse,losango,cilindro,hexagono,paralelogramo,trapezio,triangulo,pentagono,estrela,cruz,seta,documento,balao,nuvem' &&
    r.naoArmou && r.expandido === 'true' && r.marcadas === 0 && r.aDireita && r.colunas === 4 && r.desenhos === 16 &&
    r.fechou && r.armou && r.botaoMostra === 'elipse' &&
    r.bloco.tipo === 'forma' && r.bloco.forma === 'elipse' && r.erroCaixa >= 0 && r.erroCaixa <= 2 && r.desarmou && r.botaoDepois === 'elipse' &&
    r.reabriu && r.elipseMarcada === 'elipse' && r.escFecha && r.escNaoArma && r.foraFecha && r.foraNaoArma && r.botaoFecha && r.nadaCriado &&
    r.botaoSegue === 'elipse'
  return r
})()
