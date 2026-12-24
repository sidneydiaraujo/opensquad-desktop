// estado: casa
// 0.4.19: barra de ferramentas vertical na borda esquerda da lousa. Documento de blocos vazio, terminais t1 e t2:
// 1. a barra fica a esquerda, a 14 px da borda e a 74 px do topo (F8a), sem encostar no zoom (canto de baixo) nem no
//    minimapa; tem 10 botoes em 4 grupos (e, acima, o bloco dos 3 botoes de gaveta; o "novo quadro" de T44.3 e um grupo so dele), so a mao acesa; os controles do
//    zoom nao tem mais o botao do modo nem o de templates;
// 2. (0.4.20) sticky, forma e frame armam a ferramenta e nascem do arrasto, na caixa desenhada (em qualquer direcao),
//    ja em edicao; texto nasce no ponto do clique; Esc e um segundo clique no botao desarmam sem criar
//    (T43.2: a forma antes abre a caixa de escolha; aqui se escolhe o retangulo; a caixa em si e do `escolher-forma`);
// 3. o botao de desfazer tira o ultimo (texto); o de refazer devolve;
// 4. o botao de templates abre o painel; Esc fecha;
// 5. a dica aparece a direita do botao no hover;
// 6. (T44.3) o botao de novo quadro e o primeiro, tem a dica que ensina o duplo clique e abre a janela de novo quadro; Esc fecha.
// Fotos: 1-barra, 2-quatro-blocos, 3-dica.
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
  const botao = (id) => q(`.barra-ferramentas-botao[data-ferramenta="${id}"]`)
  const caixa = (el) => el.getBoundingClientRect()
  // a forma nao arma direto (T43.2): o clique abre a caixa e se escolhe o retangulo, o de sempre
  const armar = async (tipo) => {
    botao(tipo).click()
    if (tipo !== 'forma') return
    await ate(() => !!q('.escolha-forma'), 10)
    q('.escolha-forma-item[data-forma="retangulo"]')?.click()
  }
  const cruza = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

  await ate(() => !!q('[data-quadro="t1"]'), 60)
  await espera(1200)

  await passo('1 lugar', async () => {
    const barra = caixa(q('.barra-ferramentas'))
    const pane = caixa(q('.react-flow__pane'))
    r.largura = Math.round(barra.width)
    r.distanciaDaBorda = Math.round(barra.left - pane.left)
    r.topo = Math.round(barra.top - pane.top)
    r.botoesDeGaveta = todos('.barra-gaveta-botao').map((b) => b.dataset.gavetaBotao).join()
    r.encostaNoZoom = cruza(barra, caixa(q('.react-flow__controls')))
    r.encostaNoMinimapa = q('.react-flow__minimap') ? cruza(barra, caixa(q('.react-flow__minimap'))) : false
    r.botoes = todos('.barra-ferramentas-botao').map((b) => b.dataset.ferramenta)
    r.tracos = todos('.barra-ferramentas-traco').length
    r.acesos = todos('.barra-ferramentas-botao.ativa').map((b) => b.dataset.ferramenta)
    r.botoesDoZoom = todos('.react-flow__controls button').length
    await prova.foto('1-barra')
  })

  await passo('2 desenhar', async () => {
    const pane = caixa(q('.react-flow__pane'))
    const [, tx, ty, k] = q('.react-flow__viewport').style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/).map(Number)
    const naLousa = (p) => ({ x: (p.x - pane.left - tx) / k, y: (p.y - pane.top - ty) / k })
    const solto = (p) => ({ type: 'mouseUp', ...p, button: 'left', clickCount: 1 })
    const apertar = (p) => ({ type: 'mouseDown', ...p, button: 'left', clickCount: 1 })
    const mover = (p) => ({ type: 'mouseMove', ...p, button: 'left', modifiers: ['leftButtonDown'] })
    // cada tipo num canto da vista; texto so com clique
    // abaixo dos terminais t1/t2 (bloco fica sempre atras de terminal)
    // e a direita da gaveta aberta (F8a: ela flutua por cima da lousa ate x=356; o frame comeca 160 px a esquerda)
    const fimDaGaveta = q('aside.gaveta:not([hidden])')?.getBoundingClientRect().right ?? 0
    // abaixo do quadro mais baixo de fato (F19): em cima de um terminal, o bloco novo vai para outro lugar livre
    const fundoDosQuadros = Math.max(0, ...[...document.querySelectorAll('.react-flow__node-quadro')].map((n) => n.getBoundingClientRect().bottom))
    const base = { x: Math.round(Math.max(pane.left + pane.width * 0.3, fimDaGaveta + 200)), y: Math.round(Math.max(pane.top + pane.height * 0.47, fundoDosQuadros + 30)) }
    const roteiro = [
      { tipo: 'sticky', de: { x: base.x, y: base.y }, ate: { x: base.x + 150, y: base.y + 130 } },
      { tipo: 'forma', de: { x: base.x + 420, y: base.y + 200 }, ate: { x: base.x + 260, y: base.y + 100 } },
      { tipo: 'frame', de: { x: base.x - 160, y: base.y + 170 }, ate: { x: base.x + 200, y: base.y + 360 } },
      { tipo: 'texto', de: { x: base.x + 500, y: base.y + 260 }, ate: null },
    ]
    r.criados = []
    for (const { tipo, de, ate: fim } of roteiro) {
      const antes = (await blocos()).length
      await armar(tipo)
      await ate(() => !!q('.camada-desenho'), 10)
      const armou = !!q('.camada-desenho') && botao(tipo).classList.contains('ativa')
      let movimentos = 0
      const conta = () => movimentos++
      q('.camada-desenho')?.addEventListener('pointermove', conta)
      const meio = fim ? { x: Math.round((de.x + fim.x) / 2), y: Math.round((de.y + fim.y) / 2) } : de
      await prova.eventos([{ type: 'mouseMove', ...de }, apertar(de)])
      await espera(80)
      const passos = [1, 2, 3, 4].map((k) => ({ x: Math.round(de.x + ((meio.x - de.x) * k) / 4), y: Math.round(de.y + ((meio.y - de.y) * k) / 4) }))
      for (const p of passos) await prova.eventos([mover(p)])
      // janela escondida so pinta quadro quando pedimos: a foto solta os pointermove que o Chromium segura
      await prova.foto(`2-previa-${tipo}`)
      const previa = !!q('.camada-desenho-previa')
      if (fim) await prova.eventos([mover(fim), solto(fim)])
      else await prova.eventos([solto(de)])
      await ate(async () => (await blocos()).length > antes, 20)
      const novo = (await blocos()).at(-1)
      const c = novo?.caixa
      let erro = -1
      if (c && fim) {
        const a = naLousa(de)
        const b = naLousa(fim)
        const esperado = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), l: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }
        erro = Math.round(Math.max(Math.abs(c.x - esperado.x), Math.abs(c.y - esperado.y), Math.abs(c.largura - esperado.l), Math.abs(c.altura - esperado.h)))
      } else if (c) {
        const a = naLousa(de)
        erro = Math.round(Math.max(Math.abs(c.x - a.x), Math.abs(c.y - a.y)))
      }
      await espera(300)
      const emEdicao = await ate(() => ['TEXTAREA', 'INPUT'].includes(document.activeElement?.tagName), 8)
      r.criados.push({ tipo, veio: novo?.tipo ?? null, armou, previa, movimentos, erro, desarmou: !q('.camada-desenho'), emEdicao })
      if (tipo === 'texto') await prova.foto('2-quatro-blocos')
      await prova.eventos([{ type: 'keyDown', keyCode: 'Escape' }, { type: 'keyUp', keyCode: 'Escape' }])
      await espera(300)
    }
    // Esc com a ferramenta armada cancela sem criar; clicar de novo no botao armado tambem
    const antes = (await blocos()).length
    await armar('forma')
    await ate(() => !!q('.camada-desenho'), 10)
    await prova.eventos([{ type: 'keyDown', keyCode: 'Escape' }, { type: 'keyUp', keyCode: 'Escape' }])
    r.escCancela = await ate(() => !q('.camada-desenho'), 10)
    botao('sticky').click()
    await ate(() => !!q('.camada-desenho'), 10)
    botao('sticky').click()
    r.botaoDesarma = await ate(() => !q('.camada-desenho'), 10)
    r.naoCriou = (await blocos()).length === antes
    r.acesoDepois = todos('.barra-ferramentas-botao.ativa').map((b) => b.dataset.ferramenta).join()
  })

  await passo('3 desfazer', async () => {
    const antes = (await blocos()).length
    botao('desfazer').click()
    r.desfez = await ate(async () => (await blocos()).length === antes - 1, 20)
    r.saiuOFrame = !(await blocos()).some((b) => b.tipo === 'texto')
    botao('refazer').click()
    r.refez = await ate(async () => (await blocos()).length === antes, 20)
  })

  await passo('4 templates', async () => {
    botao('templates').click()
    r.painel = await ate(() => todos('.templates-cartao').length === 12, 20)
    await prova.eventos([{ type: 'keyDown', keyCode: 'Escape' }, { type: 'keyUp', keyCode: 'Escape' }])
    r.fechou = await ate(() => !q('.templates'), 10)
  })

  await passo('5 dica', async () => {
    const b = caixa(botao('sticky'))
    const x = Math.round(b.left + b.width / 2)
    const y = Math.round(b.top + b.height / 2)
    await prova.eventos([{ type: 'mouseMove', x, y }])
    await espera(600)
    await prova.foto('3-dica')
    await espera(600)
    await prova.foto('3-dica')
    const dica = getComputedStyle(botao('sticky'), '::after')
    r.dica = { texto: dica.content, opacidade: dica.opacity, hover: botao('sticky').matches(':hover') }
  })

  await passo('6 novo quadro', async () => {
    r.novoQuadroDica = botao('novo-quadro')?.getAttribute('data-dica') ?? null
    r.novoQuadroNaoAcende = !botao('novo-quadro')?.classList.contains('ativa')
    botao('novo-quadro').click()
    r.novoQuadroAbriu = await ate(() => !!q('.novo-quadro'), 20)
    await prova.eventos([{ type: 'keyDown', keyCode: 'Escape' }, { type: 'keyUp', keyCode: 'Escape' }])
    r.novoQuadroFechou = await ate(() => !q('.novo-quadro'), 20)
  })

  const todosOs = await blocos()
  if (todosOs.length) await lousa.blocos.aplicar([{ op: 'remover', ids: todosOs.map((b) => b.id) }])

  r.ok =
    r.erros.length === 0 &&
    r.largura === 48 && r.distanciaDaBorda <= 16 && Math.abs(r.topo - 74) <= 2 && r.botoesDeGaveta === 'quadros,historico,arquivos' && !r.encostaNoZoom && !r.encostaNoMinimapa &&
    r.botoes.join() === 'novo-quadro,selecionar,mover,sticky,texto,forma,seta,frame,templates,lista,desfazer,refazer,procurar,atalhos' && r.tracos === 3 &&
    r.acesos.join() === 'mover' && r.botoesDoZoom === 3 &&
    r.criados.every((c) => c.veio === c.tipo && c.armou && c.erro >= 0 && c.erro <= 2 && c.desarmou && c.emEdicao) &&
    r.criados.filter((c) => c.tipo !== 'texto').every((c) => c.previa) &&
    r.escCancela && r.botaoDesarma && r.naoCriou && r.acesoDepois === 'mover' &&
    r.desfez && r.saiuOFrame && r.refez && r.painel && r.fechou &&
    r.dica.texto === '"Sticky (N): clique ou arraste na lousa"' && r.dica.opacidade === '1' &&
    r.novoQuadroDica === 'Novo quadro (ou dois cliques na lousa)' && r.novoQuadroNaoAcende && r.novoQuadroAbriu && r.novoQuadroFechou
  return r
})()
