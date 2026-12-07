// estado: casa
// 0.4.19: barra de ferramentas vertical na borda esquerda da lousa. Documento de blocos vazio, terminais t1 e t2:
// 1. a barra fica a esquerda, centrada na altura da lousa, sem encostar no zoom (canto de baixo) nem no minimapa;
//    tem 9 botoes em 4 grupos, so a mao acesa; os controles do zoom nao tem mais o botao do modo nem o de templates;
// 2. sticky, texto, forma e frame criam um bloco cada, com o centro no centro da vista;
// 3. o botao de desfazer tira o ultimo (frame); o de refazer devolve;
// 4. o botao de templates abre o painel; Esc fecha;
// 5. a dica aparece a direita do botao no hover.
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
  const cruza = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

  await ate(() => !!q('[data-quadro="t1"]'), 60)
  await espera(1200)

  await passo('1 lugar', async () => {
    const barra = caixa(q('.barra-ferramentas'))
    const pane = caixa(q('.react-flow__pane'))
    r.largura = Math.round(barra.width)
    r.distanciaDaBorda = Math.round(barra.left - pane.left)
    r.centroDesviado = Math.round(Math.abs(barra.top + barra.height / 2 - (pane.top + pane.height / 2)))
    r.encostaNoZoom = cruza(barra, caixa(q('.react-flow__controls')))
    r.encostaNoMinimapa = q('.react-flow__minimap') ? cruza(barra, caixa(q('.react-flow__minimap'))) : false
    r.botoes = todos('.barra-ferramentas-botao').map((b) => b.dataset.ferramenta)
    r.tracos = todos('.barra-ferramentas-traco').length
    r.acesos = todos('.barra-ferramentas-botao.ativa').map((b) => b.dataset.ferramenta)
    r.botoesDoZoom = todos('.react-flow__controls button').length
    await prova.foto('1-barra')
  })

  await passo('2 criar', async () => {
    const pane = caixa(q('.react-flow__pane'))
    const [, tx, ty, k] = q('.react-flow__viewport').style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/).map(Number)
    const centro = { x: (pane.width / 2 - tx) / k, y: (pane.height / 2 - ty) / k }
    r.criados = []
    for (const tipo of ['sticky', 'texto', 'forma', 'frame']) {
      const antes = (await blocos()).length
      botao(tipo).click()
      await ate(async () => (await blocos()).length > antes, 20)
      const novo = (await blocos()).at(-1)
      const c = novo?.caixa
      const desvio = c ? Math.round(Math.hypot(c.x + c.largura / 2 - centro.x, c.y + c.altura / 2 - centro.y)) : -1
      r.criados.push({ tipo, veio: novo?.tipo ?? null, desvio })
      await prova.eventos([{ type: 'keyDown', keyCode: 'Escape' }, { type: 'keyUp', keyCode: 'Escape' }])
      await espera(300)
    }
    await espera(500)
    await prova.foto('2-quatro-blocos')
  })

  await passo('3 desfazer', async () => {
    const antes = (await blocos()).length
    botao('desfazer').click()
    r.desfez = await ate(async () => (await blocos()).length === antes - 1, 20)
    r.saiuOFrame = !(await blocos()).some((b) => b.tipo === 'frame')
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
    await espera(1200)
    const dica = getComputedStyle(botao('sticky'), '::after')
    r.dica = { texto: dica.content, opacidade: dica.opacity, hover: botao('sticky').matches(':hover') }
    await prova.foto('3-dica')
  })

  const todosOs = await blocos()
  if (todosOs.length) await lousa.blocos.aplicar([{ op: 'remover', ids: todosOs.map((b) => b.id) }])

  r.ok =
    r.erros.length === 0 &&
    r.largura === 48 && r.distanciaDaBorda <= 16 && r.centroDesviado <= 4 && !r.encostaNoZoom && !r.encostaNoMinimapa &&
    r.botoes.join() === 'selecionar,mover,sticky,texto,forma,frame,templates,desfazer,refazer' && r.tracos === 3 &&
    r.acesos.join() === 'mover' && r.botoesDoZoom === 3 &&
    r.criados.every((c) => c.veio === c.tipo && c.desvio >= 0 && c.desvio <= 2) &&
    r.desfez && r.saiuOFrame && r.refez && r.painel && r.fechou &&
    r.dica.texto === '"Sticky"' && r.dica.opacidade === '1'
  return r
})()
