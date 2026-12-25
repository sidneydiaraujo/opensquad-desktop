// estado: time
// opcoes: sem-claude escuro
// D112, com `sem-claude`: a lua do cabecalho poe o quadro para dormir. a2 (parado) dorme no clique; a1 no meio da pergunta e
// t1 (terminal comum rodando um programa que escreve a cada 200 ms) perguntam antes, e Cancelar nao mexe. O programa do t1
// para de escrever; o topo mostra quem dorme; Acordar abre de novo. Fotos: 1-lua, 2-pergunta-agente, 3-pergunta-terminal, 4-dormindo.
;(async () => {
  const { espera } = prova
  const { app, api, apoio } = prova.dados
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const r = { erros: [] }
  const certo = (nome, ok) => {
    r[nome] = ok
    if (!ok) r.erros.push(nome)
  }
  const ate = async (c, vezes = 60) => {
    for (let i = 0; i < vezes && !(await c()); i++) await espera(250)
    return !!(await c())
  }
  const de = (id, s) => q(`[data-quadro="${id}"] ${s}`)
  const texto = (id) => todos(`[data-quadro="${id}"] .xterm-rows > div`).map((d) => d.textContent).join('')
  const salvo = async (id) => (await window.lousa.lousa.carregar()).quadros.find((x) => x.id === id)?.dormindo === true
  const dorme = (id) => !!de(id, '.quadro-dormindo') && !de(id, '.xterm')
  const ultimo = async (repoId) => Number((await window.lousa.arquivos.ler(repoId, 'pulso.txt').catch(() => ({ texto: '0' }))).texto)
  const clicar = async (el) => {
    const c = el.getBoundingClientRect()
    const p = { x: Math.round(c.left + c.width / 2), y: Math.round(c.top + c.height / 2) }
    await prova.eventos([{ type: 'mouseMove', ...p }, { type: 'mouseDown', ...p, button: 'left', clickCount: 1 }, { type: 'mouseUp', ...p, button: 'left', clickCount: 1 }])
    await espera(250)
  }

  await ate(() => ['a1', 'a2', 't1'].every((id) => /PS .*>/.test(texto(id))), 100)
  if (prova.dados.opcoes.includes('escuro')) {
    const b = (t) => todos('button, [role="radio"]').find((x) => x.textContent.trim() === t)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: ',', ctrlKey: true, bubbles: true }))
    await espera(300)
    b('Aparência').click()
    await espera(200)
    b('Escuro').click()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await espera(300)
  }
  certo('luaEmTodos', ['a1', 'a2', 'a3', 't1'].every((id) => !!de(id, '.botao-dormir')))
  await window.lousa.terminais.escrever('a1', `node "${apoio}\\falso-claude.mjs" "${app}"\r`)
  await window.lousa.terminais.escrever('t1', `node "${apoio}\\pulso.mjs" "${api}\\pulso.txt"\r`)
  certo('a1Pergunta', await ate(() => !!de('a1', '.selo-esperando')))
  certo('t1Rodando', await ate(async () => (await ultimo('r2')) > 3))
  await prova.foto('1-lua')

  // agente parado: um clique
  await clicar(de('a2', '.botao-dormir'))
  certo('a2DormiuSemPergunta', (await ate(() => dorme('a2'), 20)) && (await salvo('a2')))

  // agente com pergunta aberta: diz o que se perde; Cancelar nao mexe
  await clicar(de('a1', '.botao-dormir'))
  certo('a1Avisa', /a pergunta se perde/.test(de('a1', '.fechar-pergunta')?.textContent ?? ''))
  await prova.foto('2-pergunta-agente')
  const botao = (id, nome) => [...de(id, '.fechar-pergunta').querySelectorAll('button')].find((b) => b.textContent.trim() === nome)
  await clicar(botao('a1', 'Cancelar'))
  certo('a1Cancelou', !de('a1', '.fechar-pergunta') && !dorme('a1') && !!de('a1', '.selo-esperando'))

  // terminal comum: pergunta sempre, e o programa dele para de verdade
  await clicar(de('t1', '.botao-dormir'))
  certo('t1Avisa', /volta vazio/.test(de('t1', '.fechar-pergunta')?.textContent ?? ''))
  await prova.foto('3-pergunta-terminal')
  await clicar(botao('t1', 'Dormir'))
  certo('t1Dormiu', (await ate(() => dorme('t1'), 20)) && (await salvo('t1')))
  await espera(1500)
  const parou = await ultimo('r2')
  await espera(1500)
  r.pulso = [parou, await ultimo('r2')]
  certo('oProgramaParou', parou > 3 && r.pulso[1] === parou)

  await clicar(de('a1', '.botao-dormir'))
  await clicar(botao('a1', 'Dormir'))
  certo('a1Dormiu', await ate(() => dorme('a1'), 20))
  certo('semSeloDeAntes', !de('a1', '.selo-esperando') && !!de('a1', '.selo-dormindo') && !!de('t1', '.selo-dormindo'))
  certo('semLuaDormindo', !de('a1', '.botao-dormir') && !!de('a3', '.botao-dormir') && !dorme('a3'))
  await prova.foto('4-dormindo')

  // a gaveta sabe na hora, sem reabrir o app
  q('[data-gaveta-botao="quadros"]').click()
  certo('gavetaSabe', await ate(() => todos('aside.gaveta-quadros [title*="(dormindo)"]').length === 3, 12))
  q('[data-gaveta-botao="quadros"]').click()

  for (const id of ['a1', 't1']) de(id, '.quadro-dormindo-acordar').click()
  certo('acordaram', await ate(() => ['a1', 't1'].every((id) => !dorme(id) && /PS .*>/.test(texto(id))), 80))
  certo('salvoAcordado', !(await salvo('a1')) && !(await salvo('t1')) && (await salvo('a2')))
  certo('luaVoltou', !!de('a1', '.botao-dormir') && !!de('t1', '.botao-dormir'))
  r.ok = r.erros.length === 0
  return r
})()
