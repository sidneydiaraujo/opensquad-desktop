// estado: git
// Fatia 50: o clique num arquivo citado abre SEMPRE, com o agente redesenhando a tela a cada 50 ms (apoio/redesenho.mjs), e
// reconhece nome com acento, com espaco, repetido (a pasta citada acima manda) e de outro projeto salvo. Mede tambem quanto
// o main demora a responder enquanto procura nomes que nao existem.
;(async () => {
  const { espera } = prova
  const { app, api, apoio } = prova.dados
  const q = (s) => document.querySelector(s)
  const r = { erros: [], cliques: {} }
  const texto = () => [...document.querySelectorAll('[data-quadro="q1"] .xterm-rows > div')].map((d) => d.textContent).join('\n')
  const ate = async (condicao, vezes) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(50)
    return !!condicao()
  }
  /** Meio de um trecho de texto na tela (o texto pode estar partido em varios pedacos coloridos). */
  const ponto = (alvo) => {
    for (const linha of document.querySelectorAll('[data-quadro="q1"] .xterm-rows > div')) {
      const i = linha.textContent.indexOf(alvo)
      if (i < 0) continue
      const andar = document.createTreeWalker(linha, NodeFilter.SHOW_TEXT)
      let resto = i + Math.floor(alvo.length / 2)
      for (let no = andar.nextNode(); no; no = andar.nextNode()) {
        if (resto >= no.textContent.length) {
          resto -= no.textContent.length
          continue
        }
        const faixa = document.createRange()
        faixa.setStart(no, resto)
        faixa.setEnd(no, resto + 1)
        const c = faixa.getBoundingClientRect()
        return { x: Math.round(c.left + c.width / 2), y: Math.round(c.top + c.height / 2) }
      }
    }
    return null
  }
  const titulo = () => q('.leitor-titulo')?.innerText.replace(/\n/g, ' | ') ?? null
  /** Chega, aperta e solta sem esperar nada, como quem clica com pressa. Devolve o que o leitor abriu e em quantos ms. */
  const clicar = async (alvo) => {
    const p = ponto(alvo)
    if (!p) return { abriu: null, motivo: 'texto fora da tela' }
    const inicio = performance.now()
    await prova.eventos([
      { type: 'mouseMove', x: p.x - 30, y: p.y + 40 },
      { type: 'mouseMove', x: p.x, y: p.y },
      { type: 'mouseDown', x: p.x, y: p.y, button: 'left', clickCount: 1 },
    ])
    await espera(80)
    await prova.eventos([{ type: 'mouseUp', x: p.x, y: p.y, button: 'left', clickCount: 1 }])
    await ate(() => titulo(), 40)
    const saida = { abriu: titulo(), ms: Math.round(performance.now() - inicio) }
    q('.leitor-topo button:last-child')?.click()
    await ate(() => !titulo(), 40)
    // o segundo clique no mesmo lugar nao pode virar duplo clique
    await espera(450)
    return saida
  }

  await ate(() => /PS .*>/.test(texto()), 400)
  await window.lousa.terminais.escrever('q1', `node "${apoio}\\redesenho.mjs" "${app}" "${api}"\r`)
  await ate(() => /trabalhando \d+/.test(texto()), 200)
  await espera(1500)
  await prova.foto('1-lista')

  const ALVOS = {
    comPasta: ['plano/fatia-12.md', /^fatia-12\.md/],
    solto: ['resumo.md', /^resumo\.md \| app \/ docs$/],
    comEspaco: ['Plano geral do app.md', /^Plano geral do app\.md/],
    comAcento: ['decisões/ação.md', /^ação\.md/],
    outroProjeto: ['rotas.md', /^rotas\.md \| api/],
  }
  for (const [nome, [alvo, certo]] of Object.entries(ALVOS)) {
    const vezes = []
    for (let i = 0; i < 4; i++) vezes.push(await clicar(alvo))
    r.cliques[nome] = { certos: vezes.filter((v) => certo.test(v.abriu ?? '')).length, de: vezes.length, ms: vezes.map((v) => v.ms), exemplo: vezes[0] }
  }
  r.oQueFalta = (await clicar('sumiu.md')).abriu

  // o ponteiro acende e fica aceso com a tela redesenhando
  const p = ponto('plano/fatia-12.md')
  await prova.eventos([{ type: 'mouseMove', x: p.x - 3, y: p.y }, { type: 'mouseMove', x: p.x, y: p.y }])
  await espera(1500) // janela escondida: o movimento do mouse so chega no proximo desenho (1 por segundo)
  let acesas = 0
  r.sequencia = ''
  for (let i = 0; i < 40; i++) {
    await espera(25)
    const acesa = !!q('[data-quadro="q1"] .xterm-cursor-pointer')
    r.sequencia += acesa ? '#' : '.'
    if (acesa) acesas++
  }
  r.ponteiroAceso = `${acesas} de 40`
  await prova.foto('2-ponteiro')

  // o main continua respondendo enquanto procura 200 nomes que nao existem
  const repoIds = ['r1']
  const ida = async () => {
    const t = performance.now()
    await window.lousa.arquivos.resolver([], [], [])
    return Math.round(performance.now() - t)
  }
  r.idaSemBusca = []
  for (let i = 0; i < 10; i++) r.idaSemBusca.push(await ida())
  const inicio = performance.now()
  const busca = window.lousa.arquivos.resolver(repoIds, Array.from({ length: 200 }, (_, i) => `nada-${i}.md`), [])
  const idas = []
  for (let i = 0; i < 10; i++) idas.push(await ida())
  await busca
  r.busca200Ms = Math.round(performance.now() - inicio)
  r.idas = idas
  r.mainRespondeMs = Math.max(...idas)

  r.ok =
    r.erros.length === 0 &&
    Object.values(r.cliques).every((c) => c.certos === c.de) &&
    r.oQueFalta === null &&
    acesas >= 36 &&
    r.mainRespondeMs < 100
  return r
})()
