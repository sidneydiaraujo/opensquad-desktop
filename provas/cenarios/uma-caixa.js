// estado: contrato
// opcoes: escuro
// D114, COM CLAUDE DE VERDADE (nenhuma mensagem enviada): o quadro do agente so tem a caixa do proprio Claude. O clique
// numa mensagem pronta poe o texto nela sem enviar, com o teclado no terminal; o que a pessoa digita depois continua a
// frase. O terminal comum nao tem rodape. Fotos: 1-parado, 2-na-caixa.
;(async () => {
  const { espera } = prova
  const r = { erros: [], estados: [] }
  const certo = (nome, ok) => {
    r[nome] = ok
    if (!ok) r.erros.push(nome)
  }
  const de = (id, s) => document.querySelector(`[data-quadro="${id}"] ${s}`)
  const junto = () => [...document.querySelectorAll('[data-quadro="a1"] .xterm-rows > div')].map((d) => d.textContent).join('').replace(/\s+/g, '')
  const ate = async (c, v = 40) => {
    for (let i = 0; i < v && !c(); i++) await espera(200)
    return !!c()
  }
  let fase = null
  window.lousa.preparo.aoMudar((id, f) => id === 'a1' && (fase = f))
  window.lousa.terminais.aoEstado((id, a) => id === 'a1' && r.estados.push(a.estado))
  if (prova.dados.opcoes.includes('escuro')) {
    const b = (t) => [...document.querySelectorAll('button, [role="radio"]')].find((x) => x.textContent.trim() === t)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: ',', ctrlKey: true, bubbles: true }))
    await espera(300)
    b('Aparência').click()
    await espera(200)
    b('Escuro').click()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  }
  certo('pronto', await ate(() => fase === 'pronto', 300))
  await espera(3000)
  certo('semSegundaCaixa', document.querySelectorAll('.quadro-cartao textarea:not(.xterm-helper-textarea)').length === 0)
  const pilulas = [...document.querySelectorAll('[data-quadro="a1"] .rodape-pilula')]
  r.pilulas = pilulas.map((p) => p.textContent)
  certo('temProntas', pilulas.length >= 1 && pilulas.length <= 3)
  certo('comumSemRodape', !de('t1', '.rodape-quadro'))
  await prova.foto('1-parado')

  const frase = r.pilulas[0].replace(/\s+/g, '')
  const c = pilulas[0].getBoundingClientRect()
  const p = { x: Math.round(c.left + 20), y: Math.round(c.top + c.height / 2) }
  await prova.eventos([{ type: 'mouseMove', ...p }, { type: 'mouseDown', ...p, button: 'left', clickCount: 1 }, { type: 'mouseUp', ...p, button: 'left', clickCount: 1 }])
  certo('foiParaACaixa', await ate(() => junto().includes(frase)))
  certo('tecladoNoTerminal', document.activeElement === de('a1', '.xterm-helper-textarea'))
  await prova.eventos([...'xyz'].map((k) => ({ type: 'char', keyCode: k })))
  certo('continuaAFrase', await ate(() => junto().includes(`${frase}xyz`)))
  await espera(1500)
  certo('naoEnviou', !r.estados.includes('trabalhando') && r.estados.every((e) => e === 'parado'))
  await prova.foto('2-na-caixa')
  r.ok = r.erros.length === 0
  return r
})()
