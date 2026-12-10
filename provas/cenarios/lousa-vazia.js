// estado: livre
// F13 (foto cena-vazia.png; troca a A35 da D75): a lousa sem quadro e sem bloco mostra o convite "Por onde
// comecamos?" com os botoes Novo quadro, Templates e Retomar sessao recente. O botao abre a janela do Novo quadro;
// o duplo clique em cima do texto do convite passa para a lousa e tambem abre; com um bloco ou um terminal o
// convite some. O "+ Nota" saiu (T38.7). Fotos: 1-vazia, 2-janela, 3-com-bloco, 4-com-quadro.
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
    r.botoes = todos('.lousa-vazia-acoes button').map((b) => b.textContent.trim())
    r.semBotaoNota = !q('.botao-nova-nota')
    await prova.foto('1-vazia')
  })

  await passo('2 botao e duplo clique no recado', async () => {
    todos('.lousa-vazia-acoes button').find((b) => b.textContent.includes('Novo quadro'))?.click()
    r.botaoAbriu = await ate(() => !!q('.novo-quadro'))
    await prova.eventos([
      { type: 'keyDown', keyCode: 'Escape' },
      { type: 'keyUp', keyCode: 'Escape' },
    ])
    await ate(() => !q('.novo-quadro'))
    const c = recado().querySelector('.lousa-vazia-titulo').getBoundingClientRect()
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
    r.someComBloco = !!q('.react-flow__node-bloco') && (await ate(() => !recado()))
    await prova.foto('3-com-bloco')
    await window.lousa.blocos.aplicar([{ op: 'remover', ids: ['b_vazia'] }])
    r.voltaSemBloco = await ate(() => !!recado())
  })

  await passo('4 com quadro', async () => {
    const pano = q('.react-flow__pane').getBoundingClientRect()
    await duploClique(Math.round(pano.left + 160), Math.round(pano.bottom - 160))
    await ate(() => !!q('.novo-quadro'))
    todos('.chip-escolha').find((e) => e.querySelector('strong')?.textContent === 'Pessoal')?.click()
    await espera(300)
    todos('.novo-tipo').find((e) => e.textContent.includes('Terminal'))?.click()
    await espera(150)
    q('.novo-botoes .botao-principal')?.click()
    r.nasceu = await ate(() => todos('[data-quadro]').length === 1, 60)
    r.recadoSumiu = await ate(() => !recado())
    await prova.foto('4-com-quadro')
  })

  r.ok =
    r.erros.length === 0 &&
    r.recadoNaVazia &&
    r.texto.includes('Por onde começamos?') &&
    r.recadoDentroDaLousa &&
    r.botoes.join('|') === 'Novo quadro|Templates|Retomar sessão recente' &&
    r.semBotaoNota &&
    r.botaoAbriu &&
    r.someComBloco &&
    r.voltaSemBloco &&
    r.recadoDeixaPassar &&
    r.janelaAbriu &&
    r.janelaFechou &&
    r.nasceu &&
    r.recadoSumiu
  return r
})()
