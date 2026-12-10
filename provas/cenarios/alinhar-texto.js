// estado: casa
// Fatia 43 (T43.1): posicao do texto nos blocos. Um bloco de texto (markdown) e um frame na lousa; o de texto e
// selecionado com um clique de verdade, a barra mostra o botao novo ao lado da fonte, a mini grade 3x3 abre com a
// celula "em cima, a esquerda" marcada (o padrao do tipo), e "embaixo, a direita" move o texto na hora: o estilo da
// tela e o campo `alinhar` do documento batem, e o texto fica mesmo no canto de baixo a direita da caixa. Um Ctrl+Z
// volta (o padrao do tipo, explicito). Esc fecha a grade. No frame, o titulo vai para baixo da caixa, a direita.
// Fotos: 1-embaixo-direita, 2-frame.
;(async () => {
  const { espera } = prova
  const r = { erros: [] }
  const lousa = window.lousa
  const q = (s) => document.querySelector(s)
  const ate = async (condicao, vezes = 60) => {
    for (let i = 0; i < vezes && !(await condicao()); i++) await espera(150)
    return !!(await condicao())
  }
  const passo = async (nome, corpo) => {
    try {
      await corpo()
    } catch (e) {
      r.erros.push(`${nome}: ${String((e && e.stack) || e)}`)
    }
  }
  const no = (id) => q(`.react-flow__node-bloco[data-id="${id}"]`)
  const doc = async () => (await lousa.blocos.listar()).doc
  const bloco = async (id) => (await doc()).blocos.find((b) => b.id === id)
  const clicar = async (el) => {
    const b = el.getBoundingClientRect()
    const p = { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }
    await prova.eventos([
      { type: 'mouseMove', ...p },
      { type: 'mouseDown', ...p, button: 'left', clickCount: 1 },
      { type: 'mouseUp', ...p, button: 'left', clickCount: 1 },
    ])
    await espera(350)
  }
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
  const desfazer = async () => {
    await prova.eventos([
      { type: 'keyDown', keyCode: 'z', modifiers: ['control'] },
      { type: 'keyUp', keyCode: 'z', modifiers: ['control'] },
    ])
    await espera(500)
  }
  const botao = () => q('.barra-selecao [data-menu="alinhar"] .barra-controle')
  const grade = () => q('.barra-menu-alinhar')
  // onde o texto de fato esta: o retangulo da primeira linha de texto dentro do `.bloco-md`
  const textoNaCaixa = (id) => {
    const md = no(id).querySelector('.bloco-md')
    const p = md.querySelector('.bloco-md-int p') ?? md
    const rg = document.createRange()
    rg.selectNodeContents(p)
    const t = rg.getBoundingClientRect()
    const c = md.getBoundingClientRect()
    return { esquerda: Math.round(t.left - c.left), direita: Math.round(c.right - t.right), cima: Math.round(t.top - c.top), baixo: Math.round(c.bottom - t.bottom) }
  }

  await ate(() => q('[data-quadro="t1"] .xterm-rows'), 120)
  const atual = await doc()
  if (atual.blocos.length) await lousa.blocos.aplicar([{ op: 'remover', ids: atual.blocos.map((b) => b.id) }])
  const pane = q('.react-flow__pane').getBoundingClientRect()
  const [, tx, ty, k] = q('.react-flow__viewport').style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/).map(Number)
  // abaixo dos dois terminais do estado `casa` (no centro, o bloco nasce atras deles e o clique pega o terminal)
  const cx = (pane.width * 0.45 - tx) / k
  const cy = (pane.height * 0.78 - ty) / k
  const base = (id, x, y, largura, altura) => ({
    id, caixa: { x: Math.round(cx + x), y: Math.round(cy + y), largura, altura }, z: 0, rev: 0, origem: { de: 'usuario' },
  })
  await lousa.blocos.aplicar([
    { op: 'criar', bloco: { ...base('b_alinhar', -160, -60, 320, 160), tipo: 'texto', texto: 'Texto para alinhar', tamanho: 'm' } },
    { op: 'criar', bloco: { ...base('b_frame', 220, -60, 260, 160), tipo: 'frame', titulo: 'Titulo do frame', cor: 'azul', z: -1 } },
  ])
  r.naTela = await ate(() => !!no('b_alinhar'))
  await espera(600)
  await soltar()

  await passo('1 grade no texto', async () => {
    r.padraoNoDoc = (await bloco('b_alinhar')).alinhar ?? null // sem o campo: o documento salvo nao muda
    r.antes = textoNaCaixa('b_alinhar')
    await clicar(no('b_alinhar'))
    r.selecionado = no('b_alinhar').classList.contains('selected')
    r.botao = await ate(() => !!botao())
    await clicar(botao())
    r.gradeAbriu = await ate(() => !!grade())
    r.celulas = grade()?.querySelectorAll('button').length
    r.marcadaAoAbrir = [...(grade()?.querySelectorAll('button.atual') ?? [])].map((b) => b.dataset.alinhar)
    await clicar(q('[data-alinhar="direita-baixo"]'))
    r.gradeFechou = await ate(() => !grade())
    const gravado = await ate(async () => (await bloco('b_alinhar')).alinhar?.v === 'baixo')
    r.gravado = gravado ? (await bloco('b_alinhar')).alinhar : (await bloco('b_alinhar')).alinhar ?? null
    const md = no('b_alinhar').querySelector('.bloco-md')
    const css = getComputedStyle(md)
    r.estilo = { textAlign: css.textAlign, justify: css.justifyContent, direcao: css.flexDirection }
    r.depois = textoNaCaixa('b_alinhar')
    // o botao passou a mostrar o novo alinhamento (tres tracos encostados a direita)
    const tracos = [...botao().querySelectorAll('.alinhar-traco')].map((t) => Number(t.getAttribute('x')) + Number(t.getAttribute('width')))
    r.tracosADireita = tracos.length === 3 && tracos.every((x) => x === 16)
    await prova.foto('1-embaixo-direita')
  })

  await passo('2 marca a celula atual ao reabrir e Esc fecha', async () => {
    await clicar(botao())
    await ate(() => !!grade())
    r.marcadaDepois = [...grade().querySelectorAll('button.atual')].map((b) => b.dataset.alinhar)
    r.focoNaMarcada = document.activeElement?.dataset?.alinhar ?? null
    await prova.eventos([{ type: 'keyDown', keyCode: 'Escape' }, { type: 'keyUp', keyCode: 'Escape' }])
    r.escFechou = await ate(() => !grade())
    r.focoVoltou = document.activeElement === botao()
  })

  await passo('3 Ctrl+Z volta', async () => {
    await desfazer()
    const b = await bloco('b_alinhar')
    r.desfeito = b.alinhar ?? null
    r.estiloDesfeito = { textAlign: getComputedStyle(no('b_alinhar').querySelector('.bloco-md')).textAlign }
    r.voltou = textoNaCaixa('b_alinhar')
  })

  await passo('4 frame', async () => {
    await soltar()
    // o titulo do frame (fora da caixa): padrao acima da borda; com baixo + direita, abaixo da caixa e encostado a direita
    const titulo = () => no('b_frame').querySelector('.bloco-frame-titulo')
    const caixaDe = () => no('b_frame').getBoundingClientRect()
    r.tituloAntes = { acima: titulo().getBoundingClientRect().bottom <= caixaDe().top + 1 }
    await lousa.blocos.aplicar([{ op: 'atualizar', id: 'b_frame', revBase: (await bloco('b_frame')).rev, campos: { alinhar: { h: 'direita', v: 'baixo' } } }])
    await ate(() => getComputedStyle(titulo()).right === '6px', 30)
    await espera(300)
    const t = titulo().getBoundingClientRect()
    const c = caixaDe()
    r.tituloDepois = { abaixo: t.top >= c.bottom - 1, aDireita: Math.round(c.right - t.right) }
    await prova.foto('2-frame')
  })

  r.ok =
    r.erros.length === 0 && r.naTela && r.padraoNoDoc === null && r.selecionado && r.botao && r.gradeAbriu && r.celulas === 9 &&
    r.marcadaAoAbrir.length === 1 && r.marcadaAoAbrir[0] === 'esquerda-cima' && r.gradeFechou &&
    r.gravado?.h === 'direita' && r.gravado?.v === 'baixo' &&
    r.estilo.textAlign === 'right' && r.estilo.justify === 'safe flex-end' && r.estilo.direcao === 'column' &&
    // antes: encostado em cima a esquerda; depois: encostado embaixo a direita (a folga e a margem de 6-8 px do bloco)
    r.antes.esquerda < 14 && r.antes.cima < 14 && r.depois.direita < 14 && r.depois.baixo < 14 && r.depois.esquerda > 40 && r.depois.cima > 40 &&
    r.tracosADireita &&
    r.marcadaDepois.length === 1 && r.marcadaDepois[0] === 'direita-baixo' && r.focoNaMarcada === 'direita-baixo' && r.escFechou && r.focoVoltou &&
    r.desfeito?.h === 'esquerda' && r.desfeito?.v === 'cima' && r.estiloDesfeito.textAlign === 'left' && r.voltou.esquerda < 14 && r.voltou.cima < 14 &&
    r.tituloAntes.acima && r.tituloDepois.abaixo && r.tituloDepois.aDireita <= 8
  return r
})()
