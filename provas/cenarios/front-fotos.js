// estado: demo
// F0 do front novo (D84): fotografa as telas que a Proposta C redesenha, para comparar antes e depois
// com docs/discovery/front-novo/proposta-c/referencias/. Fotos (janela inteira; o topo aparece em todas): 1-lousa,
// 2-lateral, 3-paleta, 4-novo-quadro, 5-leitor, 6-quadro-ampliado. Opcao `escuro`: as mesmas fotos no tema escuro (vale a partir da
// F1, que cria o tema claro; ate la o app so tem o escuro e a opcao nao muda nada).
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const r = { erros: [], fotos: [] }
  window.addEventListener('error', (e) => r.erros.push(String(e.message)))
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
  const tecla = (keyCode, modifiers = []) =>
    prova.eventos([
      { type: 'keyDown', keyCode, modifiers },
      { type: 'keyUp', keyCode, modifiers },
    ])
  const foto = async (nome) => {
    await prova.foto(nome)
    r.fotos.push(nome)
  }
  const fecharComEsc = async (seletor) => {
    await tecla('Escape')
    await ate(() => !q(seletor), 12)
  }

  if (prova.dados.opcoes.includes('escuro')) {
    // a F1 troca isto pelo jeito oficial de escolher o tema (ajustes > aparencia)
    localStorage.setItem('lousa.tema', 'escuro')
    document.documentElement.dataset.tema = 'escuro'
    r.tema = 'escuro'
  }

  await ate(() => q('[data-quadro="t1"] .xterm') && q('.arvore-raiz'), 120)
  await espera(1500) // o prompt do terminal aparece e a lousa assenta

  await passo('1 lousa', () => foto('1-lousa'))

  await passo('2 lateral aberta', async () => {
    const docs = q('.arvore-linha[title="docs"]')
    if (docs?.getAttribute('aria-expanded') !== 'true') docs?.click()
    await espera(400)
    await foto('2-lateral')
  })

  await passo('3 paleta', async () => {
    q('[data-quadro="t1"] .xterm-helper-textarea')?.focus()
    await tecla('K', ['control'])
    r.paleta = await ate(() => q('.paleta'))
    await espera(300)
    await foto('3-paleta')
    await fecharComEsc('.paleta')
  })

  await passo('4 novo quadro', async () => {
    // duplo clique num canto vazio da lousa abre a janelinha do Novo quadro (D75)
    const pane = q('.react-flow__pane').getBoundingClientRect()
    // abaixo dos quadros e longe do minimapa e da barra de ferramentas
    const x = Math.round(pane.left + pane.width * 0.55)
    const y = Math.round(pane.bottom - 150)
    await prova.eventos([
      { type: 'mouseDown', x, y, button: 'left', clickCount: 2 },
      { type: 'mouseUp', x, y, button: 'left', clickCount: 2 },
    ])
    r.novoQuadro = await ate(() => q('.novo-quadro'), 16)
    await espera(300)
    await foto('4-novo-quadro')
    await fecharComEsc('.novo-quadro')
  })

  await passo('5 leitor', async () => {
    const docs = q('.arvore-linha[title="docs"]')
    if (docs?.getAttribute('aria-expanded') !== 'true') docs?.click()
    await ate(() => q('.arvore-linha[title="docs/notas.md"]'))
    q('.arvore-linha[title="docs/notas.md"]').click()
    r.leitor = await ate(() => q('.leitor'))
    await espera(500)
    await foto('5-leitor')
  })

  await passo('6 quadro ampliado', async () => {
    // a prova so fotografa a janela inteira: o "quadro de perto" e o quadro ampliado (por ultimo,
    // porque o zoom no quadro nao volta com Esc)
    q('[data-quadro="t1"] .botao-acao-ampliar').click()
    await espera(800)
    await foto('6-quadro-ampliado')
  })

  r.ok = r.erros.length === 0 && r.fotos.length === 6 && r.paleta && r.novoQuadro && r.leitor
  return r
})()
