// estado: demo
// F0 do front novo (D84): fotografa as telas que a Proposta C redesenha, para comparar antes e depois
// com docs/discovery/front-novo/proposta-c/referencias/. Fotos (janela inteira; o topo aparece em todas): 1-lousa,
// 2-lateral, 3-paleta, 4-novo-quadro, 5-leitor, 7-ilha, 8-gaveta-quadros, 9-gaveta-historico, 10-varios, 11-ajustes, 12 a 14 (secoes Contas, Terminal, Agentes), 6-quadro-ampliado (por ultimo). Opcao `escuro`: as mesmas fotos no tema escuro,
// escolhido do jeito oficial (engrenagem > Aparencia > Tema da tela > Escuro; F1b), que tambem prova o canal
// `app:aparenciaJanela`. Sem a opcao, o app abre no tema claro (padrao).
// Opcao `roxo` (F2): troca a cor de destaque para roxo e confere que so a marca mudou (as quatro cores de estado
// ficam iguais); combina com `escuro`. O destaque e escolhido do jeito oficial (engrenagem > Aparencia > Cor de destaque > Roxo; Fatia 46), e a prova
// confere que ele ficou no preferencias.json do main.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  // F9a: a engrenagem abre a janela de Configuracoes; cada parte antiga mora numa secao dela
  const abrirAjustes = async (nome) => {
    if (!document.querySelector('.config-janela')) document.querySelector('.topo-engrenagem').click()
    for (let i = 0; i < 40 && !document.querySelector('.config-janela'); i++) await prova.espera(100)
    ;[...document.querySelectorAll('.config-item')].find((b) => b.textContent.includes(nome))?.click()
    await prova.espera(300)
  }
  const fecharAjustes = async () => {
    document.querySelector('.config-fechar')?.click()
    await prova.espera(300)
  }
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
    await passo('tema escuro', async () => {
      // jeito oficial: o radio "Escuro" do "Tema da tela" no painel da engrenagem (trocarTema grava `lousa.tema`)
      await ate(() => q('[aria-label="Contas e configurações"]'), 40)
      await abrirAjustes('Aparência')
      await ate(() => q('[aria-label="Tema da tela"] [role="radio"]'), 20)
      const escuro = [...document.querySelectorAll('[aria-label="Tema da tela"] [role="radio"]')].find((b) => b.textContent === 'Escuro')
      escuro.click()
      await espera(400)
      await fecharAjustes()
      await ate(() => !q('.config-janela'), 12)
      r.tema = document.documentElement.dataset.tema
      r.temaGuardado = (await window.lousa.preferencias.ler()).valores['lousa.tema'] ?? null
    })
  }

  if (prova.dados.opcoes.includes('roxo')) {
    await passo('destaque roxo', async () => {
      const raiz = document.documentElement
      const lerVar = (nome) => getComputedStyle(raiz).getPropertyValue(nome).trim().toUpperCase()
      const estados = () => ['--trab', '--esp', '--ok', '--perigo'].map(lerVar).join('|')
      const antes = estados()
      r.marcaAntes = lerVar('--marca')
      // jeito oficial (Fatia 46): engrenagem > Aparencia > Cor de destaque > Roxo
      await abrirAjustes('Aparência')
      await ate(() => q('[aria-label="Cor de destaque"] [role="radio"]'), 20)
      ;[...document.querySelectorAll('[aria-label="Cor de destaque"] [role="radio"]')].find((b) => b.getAttribute('aria-label') === 'Roxo')?.click()
      await espera(400)
      await fecharAjustes()
      await ate(() => !q('.config-janela'), 12)
      const escuro = raiz.dataset.tema === 'escuro'
      r.destaque = raiz.dataset.destaque
      r.destaqueGuardado = (await window.lousa.preferencias.ler()).valores['lousa.destaque'] ?? null
      r.marca = lerVar('--marca')
      r.marcaEsperada = escuro ? '#A08FFF' : '#6A4FF0'
      r.marcaTx = lerVar('--marca-tx')
      r.marcaTxEsperada = escuro ? '#0D1416' : '#FFFFFF'
      r.estadosIguais = estados() === antes
    })
  }

  await ate(() => q('[data-quadro="t1"] .xterm') && q('.arvore-raiz'), 120)
  await espera(1500) // o prompt do terminal aparece e a lousa assenta

  // pedido 4: o topo e a barra flutuam por cima da lousa; o estado demo tem os quadros encostados no
  // alto a esquerda. Arrasta a lousa com o botao do meio (usePanoMeio) para eles sairem de baixo das ilhas.
  await passo('afastar do topo', async () => {
    const pane = q('.react-flow__pane').getBoundingClientRect()
    const x = Math.round(pane.left + pane.width * 0.6)
    const y = Math.round(pane.bottom - 120)
    await prova.eventos([
      { type: 'mouseMove', x, y },
      { type: 'mouseDown', x, y, button: 'middle', clickCount: 1 },
      { type: 'mouseMove', x: x + 40, y: y + 40, button: 'middle' },
      { type: 'mouseMove', x: x + 80, y: y + 70, button: 'middle' },
      { type: 'mouseUp', x: x + 80, y: y + 70, button: 'middle', clickCount: 1 },
    ])
    await espera(400)
  })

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

  // pedido 4 (F6–F8): a ilha aberta, as gavetas Quadros e Historico e dois quadros selecionados
  await passo('7 ilha', async () => {
    q('.leitor [aria-label*="Fechar"]')?.click()
    q('.topo-ilha .ilha-abrir').click()
    r.ilha = await ate(() => q('.ilha-painel'), 12)
    await espera(300)
    await foto('7-ilha')
    q('.topo-ilha .ilha-abrir').click()
    r.ilhaFechou = await ate(() => !q('.ilha-painel'), 12)
  })

  await passo('8 gaveta quadros', async () => {
    q('[data-gaveta-botao="quadros"]').click()
    await espera(400)
    await foto('8-gaveta-quadros')
  })

  await passo('9 gaveta historico', async () => {
    q('[data-gaveta-botao="historico"]').click()
    await espera(400)
    await foto('9-gaveta-historico')
    q('[data-gaveta-botao="historico"]').click() // fecha a gaveta
    await espera(300)
  })

  await passo('10 varios', async () => {
    // como na prova envio: o primeiro clique simples, o segundo com o Control apertado de verdade
    for (const [id, ctrl] of [['t1', false], ['t2', true]]) {
      const c = q(`[data-quadro="${id}"] .quadro-pasta`).getBoundingClientRect()
      const x = Math.round(c.left + c.width / 2)
      const y = Math.round(c.top + c.height / 2)
      const modifiers = ctrl ? ['control'] : []
      await prova.eventos([
        ...(ctrl ? [{ type: 'keyDown', keyCode: 'Control', modifiers }] : []),
        { type: 'mouseMove', x, y },
        { type: 'mouseDown', x, y, button: 'left', clickCount: 1, modifiers },
        { type: 'mouseUp', x, y, button: 'left', clickCount: 1, modifiers },
        ...(ctrl ? [{ type: 'keyUp', keyCode: 'Control' }] : []),
      ])
      await espera(200)
    }
    r.painelNoVarios = !!q('.ilha-painel')
    r.selecionados = document.querySelectorAll('.quadro-selo-sel').length
    r.varios = await ate(() => document.querySelectorAll('.quadro-selo-sel').length >= 2, 12)
    await espera(300)
    await foto('10-varios')
    await fecharComEsc('.quadro-selo-sel')
  })

  await passo('11 ajustes', async () => {
    // F9a: a engrenagem abre a janela de Configuracoes na Aparencia (foto ajustes.png)
    await abrirAjustes('Aparência')
    r.ajustes = !!q('.config-janela')
    await foto('11-ajustes')
    // F9b: as secoes redesenhadas (fotos ajustes-contas/terminal/agentes.png)
    for (const [secao, nome] of [['Contas', '12-ajustes-contas'], ['Terminal', '13-ajustes-terminal'], ['Agentes', '14-ajustes-agentes']]) {
      await abrirAjustes(secao)
      await foto(nome)
    }
    await fecharAjustes()
  })

  await passo('6 quadro ampliado', async () => {
    // a prova so fotografa a janela inteira: o "quadro de perto" e o quadro ampliado (por ultimo,
    // porque o zoom no quadro nao volta com Esc)
    q('[data-quadro="t1"] .botao-acao-ampliar').click()
    await espera(800)
    await foto('6-quadro-ampliado')
  })

  const roxoOk = !prova.dados.opcoes.includes('roxo') || (r.destaque === 'roxo' && r.destaqueGuardado === 'roxo' && r.marca === r.marcaEsperada && r.marcaTx === r.marcaTxEsperada && r.estadosIguais === true)
  r.ok = r.erros.length === 0 && roxoOk && (!prova.dados.opcoes.includes('escuro') || (r.tema === 'escuro' && r.temaGuardado === 'escuro')) && r.fotos.length === 14 && r.ajustes && r.ilha && r.varios && r.paleta && r.novoQuadro && r.leitor
  return r
})()
