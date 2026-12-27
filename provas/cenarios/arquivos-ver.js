// estado: demo
// opcoes: escuro
// D116: o leitor mostra o arquivo como ele e. HTML roda como no navegador (CSS, script, imagem, clique, segunda pagina, memoria)
// numa caixa isolada: nao alcanca a ponte do app, a tela, o .env, JSON nem arquivo de fora da pasta, e se travar o app continua.
// JSON em arvore, CSV em tabela, imagem no leitor, codigo com cor. A pasta de exemplo vem de provas/apoio/arquivos-ver.
// Fotos: 1-pagina, 2-celular, 3-painel, 4-json, 5-tabela, 6-imagem, 7-codigo.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const r = { erros: [], tempos: {} }
  const certo = (nome, ok) => {
    r[nome] = ok
    if (!ok) r.erros.push(nome)
  }
  const ate = async (c, v = 50) => {
    for (let i = 0; i < v && !c(); i++) await espera(100)
    return !!c()
  }
  const veio = {}
  window.addEventListener('message', (e) => Object.assign(veio, e.data))
  const clicar = async (el) => {
    const c = el.getBoundingClientRect()
    await clicarEm(Math.round(c.left + c.width / 2), Math.round(c.top + c.height / 2))
  }
  const clicarEm = async (x, y) => {
    await prova.eventos([{ type: 'mouseMove', x, y }, { type: 'mouseDown', x, y, button: 'left', clickCount: 1 }, { type: 'mouseUp', x, y, button: 'left', clickCount: 1 }])
    await espera(250)
  }
  const linha = (nome) => [...document.querySelectorAll('.arvore .arvore-nome')].find((e) => e.textContent.trim() === nome)?.closest('[role="treeitem"]')
  const abrir = async (nome, pronto) => {
    const t = performance.now()
    linha(nome)?.click()
    certo(`abriu ${nome}`, await ate(() => q('.leitor-titulo strong')?.textContent === nome && q(pronto)))
    r.tempos[nome] = Math.round(performance.now() - t)
    await espera(300)
  }
  const botao = (t) => [...document.querySelectorAll('.leitor button')].find((b) => b.textContent.trim() === t)
  const quadro = () => q('.leitor-folha iframe')

  if (prova.dados.opcoes.includes('escuro')) {
    const b = (t) => [...document.querySelectorAll('button, [role="radio"]')].find((x) => x.textContent.trim() === t)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: ',', ctrlKey: true, bubbles: true }))
    await espera(300)
    b('Aparência').click()
    await espera(200)
    b('Escuro').click()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  }
  await ate(() => q('[data-gaveta-botao="arquivos"]'), 100)
  q('[data-gaveta-botao="arquivos"]').click()
  await ate(() => linha('pasta-demo'))
  // a raiz pode ja estar aberta e ainda lendo: clicar cedo a fecharia
  if (!(await ate(() => linha('prototipo'), 20))) linha('pasta-demo')?.click()
  await ate(() => linha('prototipo'))
  linha('prototipo')?.click()
  await ate(() => linha('index.html'))

  // 1. a pagina roda, na tela toda
  await abrir('index.html', '.leitor-folha iframe')
  certo('rodou', await ate(() => veio.relato, 80))
  r.relato = veio.relato
  certo('comoNoNavegador', veio.relato?.estilo === 'rgb(238, 242, 255)' && veio.relato.logo && veio.relato.memoria === 'guardou')
  certo('semPonte', veio.relato?.ponte === 'undefined' && /^recusado/.test(veio.relato.ponteDoPai) && /^recusado/.test(veio.relato.telaDoPai))
  certo('naoLeSegredo', !!veio.relato && !JSON.stringify(veio.relato).includes('nao-pode-sair') && !/^200/.test(veio.relato?.env) && !/^200/.test(veio.relato?.json) && !/^200/.test(veio.relato?.fora) && !/^200/.test(veio.relato?.vizinha))
  certo('abreNaTelaToda', q('.leitor').classList.contains('amplo') && q('.leitor').getBoundingClientRect().width > innerWidth - 390) // a gaveta aberta fica ao lado
  certo('larguraDeComputador', await ate(() => veio.largura >= 1360))
  await prova.foto('1-pagina')
  // clique de verdade no botao "Somar pedido" (coluna do meio)
  const f = quadro().getBoundingClientRect()
  await prova.clique(Math.round(f.left + f.width / 2), Math.round(f.top + 217 * (f.width / quadro().clientWidth)))
  certo('cliqueNaPagina', await ate(() => veio.clique === 1, 20))

  // a pagina travada nao trava o app
  quadro().contentWindow.postMessage('travar', '*')
  let maior = 0
  for (let antes = performance.now(), fim = antes + 1500; antes < fim; ) {
    await espera(20)
    const agora = performance.now()
    maior = Math.max(maior, agora - antes)
    antes = agora
  }
  r.maiorPausaDoAppMs = Math.round(maior)
  certo('appNaoTrava', !veio.destravou && maior < 400)
  await ate(() => veio.destravou)

  // a pagina nao leva o quadro para um arquivo do PC nem para a internet; a segunda pagina abre
  quadro().contentWindow.postMessage('app', '*')
  quadro().contentWindow.postMessage('fora', '*')
  await espera(600)
  veio.destravou = false
  quadro().contentWindow.postMessage('travar', '*')
  certo('continuaNaPagina', await ate(() => veio.destravou, 60))
  quadro().contentWindow.postMessage('dois', '*')
  certo('segundaPagina', await ate(() => veio.pagina2))
  q('[aria-label="Recarregar a página"]').click()
  await espera(700)

  await clicar(botao('Celular'))
  certo('celular', await ate(() => veio.largura === 390))
  await prova.foto('2-celular')
  await clicar(botao('Computador'))
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  certo('escVoltaAoPainel', await ate(() => !q('.leitor').classList.contains('amplo')))
  await clicar(q('.leitor-ampliar'))
  await clicar(q('.leitor-ampliar'))
  certo('voltouAoPainel', !q('.leitor').classList.contains('amplo') && (await ate(() => veio.largura >= 1360)))
  await espera(400)
  await prova.foto('3-painel')
  await clicar(botao('Ver código'))
  certo('codigoDaPagina', !!q('.leitor-codigo .cod-palavra') && !quadro())

  await abrir('dados.json', '.leitor-json')
  certo('numeroInteiro', q('.leitor-json').textContent.includes('12345678901234567890'))
  const itens = [...document.querySelectorAll('.json-abre')].find((b) => b.textContent.includes('250 itens'))
  itens.click()
  await espera(200)
  certo('listaEmPartes', document.querySelectorAll('.json-abre').length < 130 && !!botao('Mostrar mais (150 escondidos)'))
  itens.scrollIntoView({ block: 'center' })
  await espera(200)
  await prova.foto('4-json')
  await clicar(botao('Fechar tudo'))
  certo('fechouTudo', document.querySelectorAll('.json-abre').length < 4)

  await abrir('vendas.csv', '.leitor-tabela table')
  certo('celulas', [...document.querySelectorAll('.leitor-tabela tbody tr:first-child td')].map((c) => c.textContent).join('|') === '1|Café|12,50|com; ponto e vírgula')
  await prova.foto('5-tabela')
  linha('partes')?.click()
  await ate(() => linha('logo.png'))
  await abrir('logo.png', '.leitor-imagem img')
  certo('imagem', await ate(() => q('.leitor-imagem img')?.naturalWidth > 0))
  await prova.foto('6-imagem')
  await abrir('somar.ts', '.leitor-codigo .cod-palavra')
  await prova.foto('7-codigo')

  // a escolha "painel" ficou guardada: a pagina reabre nele
  await abrir('index.html', '.leitor-folha iframe')
  certo('lembraOPainel', !q('.leitor').classList.contains('amplo'))
  r.ok = r.erros.length === 0
  return r
})()
