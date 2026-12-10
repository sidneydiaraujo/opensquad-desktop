// estado: demo
// CG-D2b (D91): o quadro de site na lousa, com uma pagina de teste local (o rodar.mjs sobe um servidor http em 127.0.0.1
// e passa `--site-de-prova=<origem>`; nenhum site de verdade abre). Prova: abas Terminal/Chat de IA no Novo quadro (9 IAs,
// apelido, "Abrir chat"); a pagina nativa so aparece com o corpo inteiro na area, sem flutuante por cima e sem menu aberto;
// acompanha a lousa; esconde com Ctrl+K, Configuracoes, Novo quadro, pergunta de fechar e zoom < 0,5; o link para fora
// vira "Link aberto no navegador"; recarregar, dormir, acordar e remover.
// A view nativa nao entra na foto nem recebe o mouse da prova: os limites se conferem pelo registro do que a tela mandou ao
// main (`window.__siteRegistro`) e a pagina pelo titulo no cabecalho. O "clique" no link: o cenario tira a foto
// "6-antes-do-link", o rodar.mjs ve o arquivo e avisa o servidor, e a pagina clica (a CSP da tela so deixa 'self').
// Fotos: 1-novo-chat-claro, 2-novo-chat-escolhido-claro, 3-site-claro, 4-site-escuro, 5-novo-chat-escuro, 6-antes-do-link,
// 6-link-fora, 7-dormindo.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const r = { erros: [], fotos: [] }
  window.addEventListener('error', (e) => r.erros.push(String(e.message)))
  const ate = async (condicao, vezes = 60) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return !!condicao()
  }
  const passo = async (nome, corpo) => {
    try { await corpo() } catch (e) { r.erros.push(`${nome}: ${String((e && e.stack) || e)}`) }
  }
  const foto = async (nome) => { await prova.foto(nome); r.fotos.push(nome) }
  const tecla = (keyCode, modifiers = []) => prova.eventos([{ type: 'keyDown', keyCode, modifiers }, { type: 'keyUp', keyCode, modifiers }])
  const letra = (c) => prova.eventos([{ type: 'keyDown', keyCode: c }, { type: 'char', keyCode: c }, { type: 'keyUp', keyCode: c }])
  const clicarEm = async (x, y, clickCount = 1) => {
    await prova.eventos([{ type: 'mouseMove', x, y }, { type: 'mouseDown', x, y, button: 'left', clickCount }, { type: 'mouseUp', x, y, button: 'left', clickCount }])
    await espera(250)
  }
  const clicar = async (el) => {
    const b = el.getBoundingClientRect()
    await clicarEm(Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2))
  }

  // o que a tela mandou ao main (src/renderer/src/lousa/sites/chamadasSite.ts)
  const registro = () => window.__siteRegistro || []
  const ultima = () => registro()[registro().length - 1]
  const ultimaDe = (tipo) => [...registro()].reverse().find((c) => c.tipo === tipo)
  const motivo = () => q('[data-site]')?.dataset.motivo
  const situacao = () => q('.site-situacao')?.textContent ?? ''
  const proximo = (a, b) => Math.abs(a - b) <= 1.5
  const caixaDoCorpo = () => { const b = q('.site-corpo').getBoundingClientRect(); return { x: b.left, y: b.top, largura: b.width, altura: b.height } }
  const retanguloBate = (c) => {
    const k = caixaDoCorpo()
    const v = c?.retangulo
    return !!v && proximo(v.x, k.x) && proximo(v.y, k.y) && proximo(v.largura, k.largura) && proximo(v.altura, k.altura)
  }
  const cobre = (a, b) => a.x < b.x + b.largura && b.x < a.x + a.largura && a.y < b.y + b.altura && b.y < a.y + a.altura
  const flutuantes = () => todos('[data-sobre-lousa]').flatMap((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 ? [{ x: b.left, y: b.top, largura: b.width, altura: b.height }] : [] })

  // pan com o botao do meio (usePanoMeio): um ponto livre da lousa, passos de ate 250 px
  const pontoLivre = (dx, dy) => {
    for (let y = 120; y < innerHeight - 40; y += 40) {
      for (let x = 120; x < innerWidth - 40; x += 40) {
        const fim = { x: x + dx, y: y + dy }
        if (fim.x < 20 || fim.y < 20 || fim.x > innerWidth - 20 || fim.y > innerHeight - 20) continue
        if (document.elementFromPoint(x, y)?.classList.contains('react-flow__pane')) return { x, y }
      }
    }
    return null
  }
  const arrastarLousa = async (dx, dy) => {
    let falta = { x: dx, y: dy }
    for (let i = 0; i < 12 && (Math.abs(falta.x) > 1 || Math.abs(falta.y) > 1); i++) {
      const passoX = Math.max(-250, Math.min(250, Math.round(falta.x)))
      const passoY = Math.max(-250, Math.min(250, Math.round(falta.y)))
      const p = pontoLivre(passoX, passoY)
      if (!p) throw new Error('sem ponto livre para arrastar a lousa')
      await prova.eventos([
        { type: 'mouseMove', x: p.x, y: p.y },
        { type: 'mouseDown', x: p.x, y: p.y, button: 'middle', clickCount: 1 },
        { type: 'mouseMove', x: p.x + Math.round(passoX / 2), y: p.y + Math.round(passoY / 2), button: 'middle' },
        { type: 'mouseMove', x: p.x + passoX, y: p.y + passoY, button: 'middle' },
        { type: 'mouseUp', x: p.x + passoX, y: p.y + passoY, button: 'middle', clickCount: 1 },
      ])
      await espera(350)
      falta = { x: falta.x - passoX, y: falta.y - passoY }
    }
  }

  const abrirNovo = async () => {
    // duplo clique num canto vazio da lousa (D75): o preferido, abaixo dos dois terminais; senao o primeiro livre de baixo para cima
    const pane = q('.react-flow__pane').getBoundingClientRect()
    let x = Math.round(pane.left + pane.width * 0.4)
    let y = Math.round(pane.top + pane.height * 0.62)
    const livre = (a, b) => document.elementFromPoint(a, b)?.classList.contains('react-flow__pane')
    for (let yy = innerHeight - 40; !livre(x, y) && yy > 100; yy -= 40) {
      for (let xx = 120; xx < innerWidth - 40 && !livre(x, y); xx += 40) {
        x = xx
        y = yy
      }
    }
    await clicarEm(x, y, 1)
    await clicarEm(x, y, 2)
    return ate(() => q('.novo-quadro'), 16)
  }
  const abrirAjustes = async (nome) => {
    q('.topo-engrenagem').click()
    await ate(() => q('.config-janela'), 40)
    todos('.config-item').find((b) => b.textContent.includes(nome))?.click()
    await espera(300)
  }

  await ate(() => q('[data-quadro="t1"] .xterm') && q('.arvore-raiz'), 120)
  await espera(1500)

  await passo('0 antes', async () => {
    r.sitesAntes = ((await window.lousa.lousa.carregar()).sites ?? []).length
    r.semNoDeSite = !q('.react-flow__node-site')
  })

  await passo('1 novo quadro, aba Chat', async () => {
    r.novoAbriu = await abrirNovo()
    r.abas = todos('.novo-aba').map((b) => `${b.textContent}:${b.getAttribute('aria-selected')}`)
    // sem clicar nada: abre no Terminal de IA, como sempre foi
    r.abreNoTerminal = !!q('.novo-quadro [data-passo="3"]') && !q('.novo-sites')
    await clicar(q('.novo-aba[data-aba="chat"]'))
    r.chatAbriu = await ate(() => q('.novo-sites'), 12)
    r.cartoes = todos('.novo-site').map((b) => b.querySelector('strong')?.textContent)
    r.dicas = todos('.novo-site small').map((s) => s.textContent)
    r.monogramas = todos('.novo-site .site-mono').map((s) => s.textContent)
    r.passosDoChat = todos('.novo-quadro .novo-passo').map((p) => `${p.dataset.passo}:${p.getAttribute('aria-label')}:${p.className.match(/novo-passo-(\w+)/)?.[1]}`)
    r.botaoDesligado = q('.novo-botoes .botao-principal').disabled
    r.rotuloBotao = q('.novo-botoes .botao-principal').textContent
    await foto('1-novo-chat-claro')
  })

  await passo('2 escolhe o ChatGPT e o apelido', async () => {
    await clicar(q('.novo-site[data-site-id="chatgpt"]'))
    r.chatgptMarcado = q('.novo-site[data-site-id="chatgpt"]').getAttribute('aria-checked')
    r.chipPadrao = todos('.novo-chips [role="radio"]').map((c) => `${c.textContent}:${c.getAttribute('aria-checked')}`)
    r.botaoLigado = !q('.novo-botoes .botao-principal').disabled
    // a mesma regra do main: o que se digita vira minuscula (o "P" maiusculo chega como "p")
    await clicar(q('.novo-apelido'))
    for (const c of ['P', 'r', 'o', 'v', 'a']) await letra(c)
    r.apelidoDigitado = q('.novo-apelido').value
    r.chipsSoltos = todos('.novo-chips [role="radio"]').map((c) => c.getAttribute('aria-checked'))
    r.dica = q('.novo-dica-login')?.textContent
    await foto('2-novo-chat-escolhido-claro')
  })

  await passo('2b trocar de aba nao perde a escolha', async () => {
    await clicar(q('.novo-aba[data-aba="terminal"]'))
    r.voltouAoTerminal = !!q('.novo-quadro [data-passo="3"]') && !q('.novo-sites')
    r.rotuloTerminal = q('.novo-botoes .botao-principal').textContent
    await clicar(q('.novo-aba[data-aba="chat"]'))
    r.escolhaFicou = q('.novo-site[data-site-id="chatgpt"]')?.getAttribute('aria-checked') === 'true' && q('.novo-apelido')?.value === 'prova'
  })

  await passo('3 Abrir chat', async () => {
    await clicar(q('.novo-botoes .botao-principal'))
    r.janelaFechou = await ate(() => !q('.novo-quadro'), 16)
    r.noApareceu = await ate(() => q('.react-flow__node-site'), 16)
    const salvos = (await window.lousa.lousa.carregar()).sites ?? []
    r.salvo = salvos.map((s) => ({ qual: s.qual, conta: s.conta, largura: s.caixa.largura, altura: s.caixa.altura }))
    r.cabecalho = q('.site-cabecalho .qh-titulo')?.textContent
    r.aba = q('.site-aba .aba-nome')?.textContent
    r.monograma = q('.site-cabecalho .site-mono')?.textContent
    r.semQuadroDeVerdade = !q('[data-quadro] .site-corpo') && todos('[data-quadro]').length === 2
    await espera(600)
    r.motivoAoNascer = motivo() // o quadro nasce onde a janelinha foi aberta; pode estar fora da area
  })

  await passo('4 traz o quadro para a area livre e a pagina aparece', async () => {
    const area = q('.react-flow').getBoundingClientRect()
    const k = caixaDoCorpo()
    // centra o corpo na area, um pouco abaixo do topo
    const dx = Math.round(area.left + area.width / 2 - (k.x + k.largura / 2))
    const dy = Math.round(area.top + area.height / 2 + 30 - (k.y + k.altura / 2))
    r.arrasteParaCentrar = { dx, dy }
    await arrastarLousa(dx, dy)
    r.mostrou = await ate(() => motivo() === 'mostrando', 40)
    await espera(400)
    const m = ultimaDe('mostrar')
    r.ultimaChamada = ultima()?.tipo
    r.retanguloBate = retanguloBate(m)
    r.zoomEnviado = m?.zoom
    r.zoomDaLousa = Number(q('.controle-zoom-texto')?.textContent?.replace('%', '')) / 100
    const ret = m?.retangulo
    r.dentroDaArea = !!ret && ret.x >= area.left - 1 && ret.y >= area.top - 1 && ret.x + ret.largura <= area.right + 1 && ret.y + ret.altura <= area.bottom + 1
    r.livreDeFlutuantes = !!ret && !flutuantes().some((f) => cobre(ret, f))
    r.flutuantesMarcados = todos('[data-sobre-lousa]').length
    // a pagina de teste chegou: o titulo dela aparece no cabecalho
    r.paginaChegou = await ate(() => situacao().includes('Página de prova'), 60)
    r.situacaoComPagina = situacao()
    await foto('3-site-claro')
  })

  await passo('5 a pagina acompanha a lousa', async () => {
    const antes = ultimaDe('mostrar')?.retangulo
    const n0 = registro().length
    await arrastarLousa(40, 30)
    await espera(500)
    // CG-D2c: no pan a pagina some uma vez e volta uma vez (nada de `mostrar` a cada quadro de animacao)
    const doPan = registro().slice(n0).map((c) => c.tipo)
    r.chamadasDoPan = doPan.join(',')
    r.panEnxuto = doPan.length === 2 && doPan[0] === 'esconder' && doPan[1] === 'mostrar'
    const depois = ultimaDe('mostrar')?.retangulo
    r.acompanhouX = depois && antes ? depois.x - antes.x : null
    r.acompanhouY = depois && antes ? depois.y - antes.y : null
    r.acompanhou = !!depois && !!antes && proximo(depois.x - antes.x, 40) && proximo(depois.y - antes.y, 30) && retanguloBate(ultimaDe('mostrar'))
    r.mesmoTamanho = !!depois && !!antes && depois.largura === antes.largura && depois.altura === antes.altura
    // sem mudanca nao se fala com o main: esperar sem mexer nao gera chamada
    const n = registro().length
    await espera(800)
    r.quietoSemChamada = registro().length === n
    // sai da area: esconde; volta: mostra
    await arrastarLousa(-1000, 0)
    r.escondeuFora = await ate(() => motivo() === 'fora-da-area' && ultima()?.tipo === 'esconder', 20)
    r.avisoFora = q('.site-aviso')?.textContent
    await arrastarLousa(1000, 0)
    r.voltou = await ate(() => motivo() === 'mostrando' && ultima()?.tipo === 'mostrar', 30)
  })

  await passo('6 menus escondem a pagina', async () => {
    q('[data-quadro="t1"] .xterm-helper-textarea')?.focus()
    await tecla('K', ['control'])
    r.paletaAbriu = await ate(() => q('.paleta'), 12)
    r.escondeuComMenu = await ate(() => motivo() === 'sobreposto' && ultima()?.tipo === 'esconder', 20)
    r.semAvisoComMenu = !q('.site-aviso')
    await tecla('Escape')
    r.voltouSemMenu = await ate(() => !q('.paleta') && motivo() === 'mostrando' && ultima()?.tipo === 'mostrar', 20)
    // zoom abaixo de 0,5: esconde ("Aproxime para usar")
    const menos = q('.react-flow__controls-zoomout')
    for (let i = 0; i < 6 && motivo() !== 'zoom'; i++) {
      await clicar(menos)
      await espera(300)
    }
    r.escondeuNoZoom = await ate(() => motivo() === 'zoom', 20)
    r.avisoZoom = q('.site-aviso')?.textContent
    const mais = q('.react-flow__controls-zoomin')
    for (let i = 0; i < 8 && motivo() === 'zoom'; i++) {
      await clicar(mais)
      await espera(300)
    }
    r.voltouDoZoom = await ate(() => motivo() === 'mostrando' || motivo() === 'fora-da-area' || motivo() === 'encosta', 20)
    r.motivoDepoisDoZoom = motivo()
  })

  await passo('6b volta para a area livre', async () => {
    if (motivo() === 'mostrando') return
    const area = q('.react-flow').getBoundingClientRect()
    const k = caixaDoCorpo()
    await arrastarLousa(Math.round(area.left + area.width / 2 - (k.x + k.largura / 2)), Math.round(area.top + area.height / 2 + 30 - (k.y + k.altura / 2)))
    r.voltouDepoisDoZoom = await ate(() => motivo() === 'mostrando', 30)
  })

  await passo('7 tema escuro', async () => {
    await abrirAjustes('Aparência')
    r.configEscondeu = await ate(() => motivo() === 'sobreposto', 20)
    await ate(() => q('[aria-label="Tema da tela"] [role="radio"]'), 20)
    todos('[aria-label="Tema da tela"] [role="radio"]').find((b) => b.textContent === 'Escuro')?.click()
    await espera(400)
    document.querySelector('.config-fechar')?.click()
    await ate(() => !q('.config-janela'), 12)
    r.temaEscuro = document.documentElement.dataset.tema
    r.voltouDaConfig = await ate(() => motivo() === 'mostrando', 30)
    await espera(300)
    await foto('4-site-escuro')
  })

  await passo('7b novo quadro, Chat, escuro', async () => {
    r.novoEscuro = await abrirNovo()
    await clicar(q('.novo-aba[data-aba="chat"]'))
    await clicar(q('.novo-site[data-site-id="claude"]'))
    r.escolhaEscuro = q('.novo-site[data-site-id="claude"]')?.getAttribute('aria-checked')
    r.chipsDoClaude = todos('.novo-chips [role="radio"]').map((c) => c.textContent)
    r.escondeuComNovo = motivo() === 'sobreposto'
    await foto('5-novo-chat-escuro')
    await tecla('Escape')
    r.novoFechouComEsc = await ate(() => !q('.novo-quadro'), 12)
    r.semSiteNovoComEsc = ((await window.lousa.lousa.carregar()).sites ?? []).length === 1
    await ate(() => motivo() === 'mostrando', 20)
  })

  await passo('8 link para fora da lista', async () => {
    r.origem = prova.dados.siteDeProva
    // esta foto e o pedido: o rodar.mjs a ve na pasta e manda o servidor pedir o clique no link
    await foto('6-antes-do-link')
    r.avisouFora = await ate(() => situacao() === 'Link aberto no navegador', 60)
    r.tomDoAviso = q('.site-situacao')?.className
    await foto('6-link-fora')
    r.avisoSumiu = await ate(() => situacao().includes('Página de prova'), 40)
    r.situacaoDepois = situacao()
    r.continuouNaPagina = motivo() === 'mostrando'
  })

  await passo('9 recarregar, dormir e acordar', async () => {
    // a pagina local carrega em milissegundos: um observador anota cada frase que o cabecalho mostra
    const frases = new Set()
    const olho = new MutationObserver(() => frases.add(situacao()))
    olho.observe(q('.site-situacao'), { childList: true, characterData: true, subtree: true })
    await clicar(q('[aria-label="Recarregar ChatGPT"]'))
    r.recarregou = await ate(() => frases.has('Carregando…'), 20)
    olho.disconnect()
    r.recarregouFim = await ate(() => situacao().includes('Página de prova'), 40)
    const mostrarAntes = registro().filter((c) => c.tipo === 'mostrar').length
    await clicar(q('[aria-label="Dormir ChatGPT"]'))
    r.dormiu = await ate(() => motivo() === 'dormindo', 20)
    r.capaDormindo = !!q('.site-corpo .quadro-dormindo')
    r.fraseDormindo = situacao()
    await espera(600)
    r.dormindoSalvo = ((await window.lousa.lousa.carregar()).sites ?? [])[0]?.dormindo === true
    r.semMostrarDormindo = registro().filter((c) => c.tipo === 'mostrar').length === mostrarAntes
    r.botoesDesligados = q('[aria-label="Dormir ChatGPT"]')?.disabled === true
    await foto('7-dormindo')
    await clicar(q('.site-acordar'))
    r.acordou = await ate(() => motivo() === 'mostrando', 30)
    r.mostrouAoAcordar = registro().filter((c) => c.tipo === 'mostrar').length > mostrarAntes
    r.paginaDeNovo = await ate(() => situacao().includes('Página de prova'), 60)
    await espera(400)
    r.acordadoSalvo = ((await window.lousa.lousa.carregar()).sites ?? [])[0]?.dormindo !== true
  })

  await passo('10 remover', async () => {
    const x = q('[aria-label="Fechar ChatGPT"]')
    x.focus()
    x.click() // sem o mouse: pelo teclado a pergunta vem antes
    r.perguntou = await ate(() => q('.fechar-pergunta'), 12)
    r.textoDaPergunta = q('.fechar-pergunta small')?.textContent
    r.escondeuNaPergunta = await ate(() => motivo() === 'sobreposto' && ultima()?.tipo === 'esconder', 20)
    await clicar(q('.fechar-pergunta .botao-perigo'))
    r.noSumiu = await ate(() => !q('.react-flow__node-site'), 20)
    await espera(500)
    r.salvosDepois = ((await window.lousa.lousa.carregar()).sites ?? []).length
    r.ultimaAoRemover = ultima()?.tipo
  })

  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  r.ok =
    r.erros.length === 0 && r.sitesAntes === 0 && r.semNoDeSite && r.novoAbriu && igual(r.abas, ['Terminal de IA:true', 'Chat de IA:false']) && r.abreNoTerminal &&
    r.chatAbriu && igual(r.cartoes, ['ChatGPT', 'DeepSeek', 'Gemini', 'Claude', 'Copilot', 'Perplexity', 'Grok', 'Le Chat', 'Qwen']) && r.monogramas.length === 9 &&
    r.dicas.length === 9 && r.botaoDesligado && r.rotuloBotao === 'Abrir chat' && r.chatgptMarcado === 'true' && igual(r.chipPadrao, ['pessoal:true']) && r.botaoLigado &&
    r.apelidoDigitado === 'prova' && igual(r.chipsSoltos, ['false']) && r.voltouAoTerminal && r.rotuloTerminal === 'Abrir quadro' && r.escolhaFicou && r.janelaFechou &&
    r.noApareceu && igual(r.salvo, [{ qual: 'chatgpt', conta: 'prova', largura: 720, altura: 520 }]) && r.cabecalho === 'ChatGPT' && r.aba === 'prova' && r.monograma === 'GP' &&
    r.semQuadroDeVerdade && r.mostrou && r.ultimaChamada === 'mostrar' && r.retanguloBate && r.dentroDaArea && r.livreDeFlutuantes && r.flutuantesMarcados >= 3 &&
    Math.abs(r.zoomEnviado - r.zoomDaLousa) < 0.02 && r.paginaChegou && r.acompanhou && r.panEnxuto && r.mesmoTamanho && r.quietoSemChamada && r.escondeuFora &&
    r.avisoFora === 'Arraste o quadro para a área livre' && r.voltou && r.paletaAbriu && r.escondeuComMenu && r.semAvisoComMenu && r.voltouSemMenu && r.escondeuNoZoom &&
    r.avisoZoom === 'Aproxime para usar' && (r.voltouDoZoom && (r.motivoDepoisDoZoom === 'mostrando' || r.voltouDepoisDoZoom)) && r.configEscondeu &&
    r.temaEscuro === 'escuro' && r.voltouDaConfig && r.novoEscuro && r.escolhaEscuro === 'true' && r.escondeuComNovo && r.novoFechouComEsc && r.semSiteNovoComEsc &&
    r.avisouFora && r.avisoSumiu && r.continuouNaPagina && r.recarregou && r.recarregouFim && r.dormiu && r.capaDormindo && r.fraseDormindo === 'Dormindo' && r.dormindoSalvo &&
    r.semMostrarDormindo && r.botoesDesligados && r.acordou && r.mostrouAoAcordar && r.paginaDeNovo && r.acordadoSalvo && r.perguntou && r.escondeuNaPergunta && r.noSumiu &&
    r.salvosDepois === 0 && r.ultimaAoRemover === 'esconder' && r.fotos.length === 8
  return r
})()
