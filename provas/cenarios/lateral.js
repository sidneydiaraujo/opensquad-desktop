// estado: demo
// F8a: a lateral virou gaveta por cima da lousa, uma por vez, aberta pelos 3 botoes no alto da barra vertical
// (quadros, historico, arquivos); clicar na aberta fecha; "Recolher" no alto da gaveta tambem fecha; a lousa nunca
// e empurrada. A arvore guarda o que estava aberto; o Ctrl+K "lateral" alterna; a escolha fica guardada
// (lousa.gaveta, e a antiga lousa.lateralRecolhida junto). O campo de busca filtra a arvore ja lida; o leitor
// abre a direita da gaveta. F8b: a gaveta Quadros lista por conta, por repositorio e recentes, e a busca filtra. Fotos: 1-aberta, 2-recolhida, 3-historico, 4-quadros, 5-leitor-fixo (T44.3: alfinete do leitor).
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const r = { erros: [] }
  const ate = async (condicao, vezes) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return condicao()
  }
  const passo = async (nome, corpo) => {
    try {
      await corpo()
    } catch (e) {
      r.erros.push(`${nome}: ${String((e && e.stack) || e)}`)
    }
  }
  // a escolha mora no preferencias.json do main (Fatia 46): a prova le pelo mesmo canal que a tela usa
  const guardado = async (chave) => (await window.lousa.preferencias.ler()).valores[chave] ?? null
  const caixa = (s) => q(s)?.getBoundingClientRect()
  const visivel = (el) => !!el && el.offsetParent !== null
  const gaveta = (nome) => q(`.gaveta[data-gaveta="${nome}"]`)
  const abertas = () => todos('.gaveta').filter(visivel).map((g) => g.dataset.gaveta)
  const botao = (nome) => q(`[data-gaveta-botao="${nome}"]`)
  const escrever = (el, texto) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, texto)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const ctrlK = async (texto) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))
    await ate(() => q('.paleta input'), 20)
    escrever(q('.paleta input'), texto)
    await ate(() => todos('.paleta [role="option"], .paleta li').some((i) => i.textContent.includes('Recolher ou mostrar')), 20)
    q('.paleta input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await espera(400)
  }

  await ate(() => q('.arvore-raiz'), 80)
  r.larguraDaJanela = window.innerWidth

  await passo('1 gaveta aberta por cima', async () => {
    // F8c: o app abre com a gaveta fechada (solta); o botao da barra abre
    r.fechadaAoAbrir = q('html').dataset.gaveta === 'nenhuma'
    botao('arquivos')?.click()
    await ate(() => q('html').dataset.gaveta === 'arquivos', 20)
    const docs = todos('.arvore-linha').find((l) => l.textContent.trim().endsWith('docs'))
    if (docs?.getAttribute('aria-expanded') !== 'true') docs?.click()
    await espera(400)
    r.docsAberta = docs?.getAttribute('aria-expanded') === 'true'
    r.abertasNoInicio = abertas().join()
    const g = caixa('.gaveta[data-gaveta="arquivos"]')
    r.gaveta = { esquerda: Math.round(g.left), topo: Math.round(g.top), largura: Math.round(g.width), baixo: Math.round(window.innerHeight - g.bottom) }
    r.lousaInteira = Math.abs(caixa('.area-lousa').width - window.innerWidth) < 2
    r.botaoAceso = botao('arquivos')?.getAttribute('aria-pressed') === 'true' && botao('historico')?.getAttribute('aria-pressed') === 'false'
    r.titulo = gaveta('arquivos').querySelector('.gaveta-titulo')?.textContent
    r.temBusca = !!gaveta('arquivos').querySelector('.gaveta-busca input')
    await prova.foto('1-aberta')
  })

  await passo('2 recolher e reabrir', async () => {
    gaveta('arquivos').querySelector('.gaveta-recolher').click()
    await espera(400)
    r.fechou = abertas().length === 0 && botao('arquivos').getAttribute('aria-pressed') === 'false'
    r.lousaNaoMexeu = Math.abs(caixa('.area-lousa').width - window.innerWidth) < 2
    r.guardou = await guardado('lousa.lateralRecolhida')
    r.guardouGaveta = await guardado('lousa.gaveta')
    await prova.foto('2-recolhida')
    botao('arquivos').click()
    await espera(400)
    r.reabriu = abertas().join() === 'arquivos'
    const docs = todos('.arvore-linha').find((l) => l.textContent.trim().endsWith('docs'))
    r.docsContinuaAberta = docs?.getAttribute('aria-expanded') === 'true'
    r.guardouAberta = await guardado('lousa.lateralRecolhida')
  })

  await passo('3 trocar de gaveta pela barra', async () => {
    botao('historico').click()
    await espera(400)
    r.historico = abertas().join() === 'historico' && gaveta('historico').querySelector('.gaveta-titulo')?.textContent === 'Histórico de sessões'
    await prova.foto('3-historico')
    botao('quadros').click()
    await espera(400)
    r.quadros = abertas().join() === 'quadros' && gaveta('quadros').querySelector('.gaveta-titulo')?.textContent === 'Quadros e pastas'
    await prova.foto('4-quadros')
    botao('quadros').click()
    await espera(300)
    r.clicarDeNovoFecha = abertas().length === 0
    botao('arquivos').click()
    await espera(300)
  })

  await passo('3b conteudo da gaveta Quadros (F8b)', async () => {
    botao('quadros').click()
    await espera(400)
    const g = gaveta('quadros')
    const itens = () => [...g.querySelectorAll('[data-quadro-gaveta]')]
    r.qgTitulos = [...g.querySelectorAll('.gq-titulo')].map((t) => t.textContent)
    r.qgQuadros = itens().length
    r.qgSigla = itens().every((i) => /^.{1,2} · \w+$|^conta removida$/.test(i.querySelector('.gq-lado')?.textContent ?? ''))
    r.qgBolinhas = itens().every((i) => !!i.querySelector('.gq-bola'))
    r.qgPastas = g.querySelectorAll('[data-repo-gaveta]').length
    const campo = g.querySelector('.gaveta-busca input')
    escrever(campo, 'zzz-nao-existe-zzz')
    await espera(300)
    r.qgSemAchado = itens().length === 0 && g.textContent.includes('Nada com')
    escrever(campo, '')
    await espera(300)
    const primeiro = itens()[0]?.querySelector('.gq-nome')?.textContent ?? ''
    escrever(campo, primeiro.slice(0, 3).toUpperCase())
    await espera(300)
    r.qgFiltrou = itens().length > 0 && itens().every((i) => i.textContent.toLowerCase().includes(primeiro.slice(0, 3).toLowerCase()))
    campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await espera(300)
    r.qgLimpou = campo.value === '' && itens().length === r.qgQuadros
    botao('quadros').click()
    await espera(300)
    botao('arquivos').click()
    await espera(300)
  })

  await passo('4 busca filtra a arvore ja lida', async () => {
    const antes = todos('.arvore-linha').length
    const arquivo = todos('.arvore-linha').find((l) => l.getAttribute('aria-expanded') === null)
    const nome = arquivo?.querySelector('.arvore-nome')?.textContent ?? ''
    const campo = gaveta('arquivos').querySelector('.gaveta-busca input')
    escrever(campo, nome.slice(0, 4).toUpperCase())
    await espera(300)
    const linhas = todos('.arvore-linha')
    r.buscaNome = nome
    r.buscaFiltrou = linhas.length > 0 && linhas.length < antes && linhas.some((l) => l.querySelector('.arvore-nome')?.textContent === nome)
    escrever(campo, 'zzz-nao-existe-zzz')
    await espera(300)
    r.buscaSemAchado = todos('.arvore-linha').length === 0 && !!gaveta('arquivos').textContent.includes('Nada com')
    campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await espera(300)
    r.buscaLimpou = campo.value === '' && todos('.arvore-linha').length === antes
  })

  await passo('5 leitor a direita da gaveta', async () => {
    const arquivo = todos('.arvore-linha').find((l) => l.getAttribute('aria-expanded') === null)
    arquivo?.click()
    r.leitorAbriu = await ate(() => q('.leitor'), 20)
    await espera(300)
    const g = caixa('.gaveta[data-gaveta="arquivos"]')
    const l = caixa('.leitor')
    r.leitorLegivel = !!l && l.width > 300 && l.left >= g.right - 1
    r.leitorSobreALousa = !!l && Math.abs(caixa('.area-lousa').width - window.innerWidth) < 2
    // T44.3: o alfinete do leitor. Fixo, a lousa comeca no fim do leitor e a barra e o zoom ficam na borda da janela
    const alfinete = q('.leitor .leitor-alfinete')
    const barraAntes = caixa('.barra-ferramentas')?.left
    alfinete?.click()
    await espera(500)
    const lf = caixa('.leitor')
    r.leitorFixo = {
      marca: document.documentElement.dataset.leitorFixo ?? null,
      guardou: await guardado('lousa.leitorFixo'),
      apertado: q('.leitor .leitor-alfinete')?.getAttribute('aria-pressed') ?? null,
      lousaComecaDepois: !!lf && Math.abs(caixa('.area-lousa').left - lf.right) <= 2,
      barraNoLugar: Math.abs((caixa('.barra-ferramentas')?.left ?? -99) - (barraAntes ?? 0)) <= 1,
      zoomNaBorda: (caixa('.react-flow__controls')?.left ?? 999) < 60,
    }
    await prova.foto('5-leitor-fixo')
    q('.leitor .leitor-alfinete')?.click()
    await espera(500)
    r.leitorSolto = {
      marca: document.documentElement.dataset.leitorFixo ?? null,
      guardou: await guardado('lousa.leitorFixo'),
      lousaInteira: Math.abs(caixa('.area-lousa').width - window.innerWidth) < 2,
    }
    q('.leitor [aria-label="Fechar o leitor"]')?.click()
    await espera(300)
  })

  await passo('6 ctrl+k alterna', async () => {
    await ctrlK('lateral')
    r.ctrlKRecolheu = abertas().length === 0
    await ctrlK('lateral')
    r.ctrlKReabriu = abertas().join() === 'arquivos'
  })

  await passo('7 alfinete fixa e solta (F8c)', async () => {
    const noX = () => Math.round(caixa('.react-flow__node')?.left ?? NaN)
    const antes = noX()
    const zoomX = () => Math.round(caixa('.react-flow__controls')?.left ?? NaN)
    const zoomAntes = zoomX()
    gaveta('arquivos').querySelector('.gaveta-alfinete').click()
    await espera(500)
    r.fixa = {
      marca: q('html').dataset.gavetaFixa,
      guardou: await guardado('lousa.gavetaFixa'),
      lousaDepois: Math.round(caixa('.area-lousa').left),
      quadroNoLugar: Math.abs(noX() - antes) <= 2,
      zoomNoLugar: Math.abs(zoomX() - zoomAntes) <= 2,
    }
    q('.react-flow__pane').click()
    await espera(300)
    r.fixa.cliqueNaLousaNaoFecha = abertas().join() === 'arquivos'
    await prova.foto('7-fixa')
    gaveta('arquivos').querySelector('.gaveta-alfinete').click()
    await espera(500)
    r.solta = { marca: q('html').dataset.gavetaFixa, lousaInteira: Math.abs(caixa('.area-lousa').width - window.innerWidth) < 2, quadroNoLugar: Math.abs(noX() - antes) <= 2 }
    q('.react-flow__pane').click()
    await espera(300)
    r.solta.cliqueNaLousaFecha = abertas().length === 0
  })

  r.ok =
    r.erros.length === 0 &&
    r.docsAberta &&
    r.abertasNoInicio === 'arquivos' &&
    r.gaveta.esquerda === 64 && r.gaveta.topo === 74 && Math.abs(r.gaveta.largura - 292) <= 2 && Math.abs(r.gaveta.baixo - 62) <= 2 &&
    r.fechadaAoAbrir && r.lousaInteira && r.botaoAceso && r.titulo === 'Arquivos' && r.temBusca &&
    r.fechou && r.lousaNaoMexeu && r.guardou === '1' && r.guardouGaveta === 'fechada' &&
    r.reabriu && r.docsContinuaAberta && r.guardouAberta === '0' &&
    r.historico && r.quadros && r.clicarDeNovoFecha &&
    r.qgTitulos.includes('Por conta') && r.qgQuadros > 0 && r.qgSigla && r.qgBolinhas && r.qgSemAchado && r.qgFiltrou && r.qgLimpou &&
    r.buscaFiltrou && r.buscaSemAchado && r.buscaLimpou &&
    r.leitorAbriu && r.leitorLegivel && r.leitorSobreALousa &&
    r.leitorFixo?.marca === 'sim' && r.leitorFixo.guardou === 'sim' && r.leitorFixo.apertado === 'true' && r.leitorFixo.lousaComecaDepois && r.leitorFixo.barraNoLugar && r.leitorFixo.zoomNaBorda &&
    r.leitorSolto?.marca === null && r.leitorSolto.guardou === 'nao' && r.leitorSolto.lousaInteira &&
    r.ctrlKRecolheu && r.ctrlKReabriu &&
    r.fixa?.marca === 'sim' && r.fixa.guardou === 'sim' && r.fixa.lousaDepois >= 350 && r.fixa.quadroNoLugar && r.fixa.zoomNoLugar && r.fixa.cliqueNaLousaNaoFecha &&
    r.solta?.marca === 'nao' && r.solta.lousaInteira && r.solta.quadroNoLugar && r.solta.cliqueNaLousaFecha
  return r
})()
