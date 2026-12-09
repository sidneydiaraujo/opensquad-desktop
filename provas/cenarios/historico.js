// estado: demo
// D48/F8a: gaveta "Histórico", aberta pelo botão da barra vertical (a das Arquivos é a outra). Lista os
// terminais da sessão; o clique num deles leva a lousa até ele, ampliado (de novo: continua ampliado, não
// volta). Fechar o t1 deixa ele no fim, apagado e sem clique. Voltar para as Arquivos mostra a árvore como
// estava. Fotos: 1-historico, 2-ampliado, 3-fechado.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const r = { erros: [] }
  const aba = (nome) => q(`[data-gaveta-botao="${nome}"]`)
  const itens = () =>
    todos('.historico-item').map((b) => ({ nome: b.querySelector('.historico-nome')?.firstChild?.textContent, fechado: b.disabled }))
  /** O quadro ocupa quase toda a area livre (a mesma medida do cenário ampliar, com as margens da F6a). */
  const enquadrado = (id) => {
    const b = q(`[data-quadro="${id}"]`).getBoundingClientRect()
    const l = q('.lousa').getBoundingClientRect()
    const gaveta = document.documentElement.dataset.gaveta !== 'nenhuma' && q('aside.gaveta:not([hidden])')?.getBoundingClientRect()
    const a = { left: gaveta ? gaveta.right + 32 : l.left + 96, right: l.right - 96, top: l.top + 74, bottom: l.bottom - 70 }
    const dentro = b.left >= a.left - 2 && b.right <= a.right + 2 && b.top >= a.top - 2 && b.bottom <= a.bottom + 2
    return dentro && Math.max(b.width / (a.right - a.left), b.height / (a.bottom - a.top)) > 0.9
  }
  const clicarItem = async (nome) => {
    todos('.historico-item').find((b) => b.textContent.includes(nome)).click()
    await espera(1200)
  }
  try {
    for (let i = 0; i < 80 && !q('[data-quadro="t2"] .xterm'); i++) await espera(250)
    // F8c: o app abre com a gaveta fechada; abre a Arquivos primeiro para a arvore estar lida
    aba('arquivos').click()
    for (let i = 0; i < 40 && todos('.arvore-linha').length < 2; i++) await espera(100)
    await espera(300)
    r.arvoreAntes = todos('.arvore-linha').length
    aba('historico').click()
    await espera(400)
    r.abas = { pastasEscondida: q('.explorador').hidden, historicoVisivel: !q('.historico').hidden }
    r.lista = itens()
    await prova.foto('1-historico')
    await clicarItem('Terminal 2')
    r.primeiro = enquadrado('t2')
    await prova.foto('2-ampliado')
    await clicarItem('Terminal 2')
    r.segundo = enquadrado('t2')
    q('[data-quadro="t1"] .botao-fechar').click()
    // o x pergunta antes (BotaoFechar): espera a pergunta e confirma
    await espera(300)
    q('[data-quadro="t1"] .fechar-botoes .botao-perigo').click()
    await espera(1500)
    r.depoisDeFechar = itens()
    await prova.foto('3-fechado')
    aba('arquivos').click()
    await espera(400)
    r.arvoreDepois = todos('.arvore-linha').length
  } catch (e) {
    r.erros.push(String((e && e.stack) || e))
  }
  const fim = r.depoisDeFechar ?? []
  r.ok =
    r.erros.length === 0 &&
    r.abas.pastasEscondida && r.abas.historicoVisivel &&
    r.lista.length === 2 && r.lista.every((i) => !i.fechado) &&
    r.primeiro && r.segundo &&
    fim.length === 2 && fim[1].nome === 'Terminal 1' && fim[1].fechado && !fim[0].fechado &&
    r.arvoreDepois === r.arvoreAntes && r.arvoreAntes > 0
  return r
})()
