// estado: livre
// A35 (D75): sem o botao "+ Novo quadro". A lousa sem terminal mostra "De duplo clique na tela para
// abrir um terminal", inclusive com um bloco de texto; o duplo clique em cima do proprio recado abre a janela do
// Novo quadro; com um terminal aberto o recado some. O "+ Nota" saiu (T38.7: a nota virou bloco). Fotos: 1-vazia,
// 2-janela, 3-com-bloco, 4-com-quadro.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const r = { erros: [] }
  const ate = async (condicao, vezes = 40) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return !!condicao()
  }
  const passo = async (nome, corpo) => {
    try {
      await corpo()
    } catch (e) {
      r.erros.push(`${nome}: ${String((e && e.stack) || e)}`)
    }
  }
  const recado = () => q('.lousa-vazia')

  const duploClique = (x, y) =>
    prova.eventos([
      { type: 'mouseMove', x, y },
      { type: 'mouseDown', x, y, button: 'left', clickCount: 1 },
      { type: 'mouseUp', x, y, button: 'left', clickCount: 1 },
      { type: 'mouseDown', x, y, button: 'left', clickCount: 2 },
      { type: 'mouseUp', x, y, button: 'left', clickCount: 2 },
    ])

  await passo('1 vazia', async () => {
    r.recadoNaVazia = await ate(() => !!recado())
    r.texto = recado()?.textContent ?? ''
    // fora do ReactFlow ele ficava escondido atras do fundo da lousa (visto na foto, nao no DOM)
    r.recadoDentroDaLousa = !!recado()?.closest('.react-flow') && getComputedStyle(recado()).visibility === 'visible'
    r.semBotaoNovoQuadro = !todos('button').some((b) => b.textContent.includes('Novo quadro'))
    r.semBotaoNota = !q('.botao-nova-nota')
    await prova.foto('1-vazia')
  })

  await passo('2 duplo clique no recado', async () => {
    const c = recado().getBoundingClientRect()
    const x = Math.round(c.left + c.width / 2)
    const y = Math.round(c.top + c.height / 2)
    const alvo = document.elementFromPoint(x, y)
    r.recadoDeixaPassar = !!alvo && !alvo.closest('.lousa-vazia') && !!alvo.closest('.react-flow__pane')
    await duploClique(x, y)
    r.janelaAbriu = await ate(() => !!q('.novo-quadro'))
    await prova.foto('2-janela')
    await prova.eventos([
      { type: 'keyDown', keyCode: 'Escape' },
      { type: 'keyUp', keyCode: 'Escape' },
    ])
    r.janelaFechou = await ate(() => !q('.novo-quadro'))
  })

  await passo('3 com bloco', async () => {
    // bloco de texto em cima do recado (o recado fica a 45% da altura, nao no centro exato)
    const pane = q('.react-flow__pane').getBoundingClientRect()
    const rec = recado().getBoundingClientRect()
    const [, tx, ty, k] = q('.react-flow__viewport').style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/).map(Number)
    const x = Math.round((rec.left + rec.width / 2 - pane.left - tx) / k - 140)
    const y = Math.round((rec.top + rec.height / 2 - pane.top - ty) / k - 30)
    const bloco = { id: 'b_vazia', tipo: 'texto', texto: 'Um texto', tamanho: 'm', caixa: { x, y, largura: 280, altura: 60 }, z: 0, rev: 0, origem: { de: 'usuario' } }
    await window.lousa.blocos.aplicar([{ op: 'criar', bloco }])
    await ate(() => q('.react-flow__node-bloco'))
    await espera(300)
    r.recadoComBloco = !!q('.react-flow__node-bloco') && !!recado()
    const n = q('.react-flow__node-bloco').getBoundingClientRect()
    const t = recado().getBoundingClientRect()
    const cruza = n.left < t.right && t.left < n.right && n.top < t.bottom && t.top < n.bottom
    const noMeio = document.elementFromPoint(Math.round(t.left + t.width / 2), Math.round(t.top + t.height / 2))
    r.blocoCobreRecado = !cruza || !!noMeio?.closest('.react-flow__node-bloco')
    await prova.foto('3-com-bloco')
  })

  await passo('4 com quadro', async () => {
    const pano = q('.react-flow__pane').getBoundingClientRect()
    await duploClique(Math.round(pano.left + 160), Math.round(pano.bottom - 160))
    await ate(() => !!q('.novo-quadro'))
    todos('.chip-escolha').find((e) => e.textContent === 'Pessoal')?.click()
    await espera(300)
    todos('.novo-botoes button').find((e) => e.textContent.includes('Abrir terminal'))?.click()
    r.nasceu = await ate(() => todos('[data-quadro]').length === 1, 60)
    r.recadoSumiu = await ate(() => !recado())
    await prova.foto('4-com-quadro')
  })

  r.ok =
    r.erros.length === 0 &&
    r.recadoNaVazia &&
    r.texto === 'Dê duplo clique na tela para abrir um terminal' &&
    r.recadoDentroDaLousa &&
    r.semBotaoNovoQuadro &&
    r.semBotaoNota &&
    r.recadoComBloco &&
    r.blocoCobreRecado &&
    r.recadoDeixaPassar &&
    r.janelaAbriu &&
    r.janelaFechou &&
    r.nasceu &&
    r.recadoSumiu
  return r
})()
