// estado: casa
// opcoes: escuro
// D113: Ajustes > Meu espaco > "Recolhe sozinha": a barra da esquerda vira uma setinha na borda, abre com o mouse nela, fica
// aberta com o mouse encostado na borda da janela, com a caixa da forma ou uma gaveta abertas, e recolhe ao sair.
// "Sempre a mostra" devolve a de antes. Fotos: 1-ajustes, 2-setinha, 3-aberta, 4-gaveta.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const r = { erros: [] }
  const certo = (nome, ok) => {
    r[nome] = ok
    if (!ok) r.erros.push(nome)
  }
  const ate = async (c, vezes = 24) => {
    for (let i = 0; i < vezes && !c(); i++) await espera(125)
    return !!c()
  }
  const tecla = (key, ctrlKey) => window.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey, bubbles: true, cancelable: true }))
  const mouse = async (x, y) => {
    await prova.eventos([{ type: 'mouseMove', x: Math.round(x), y: Math.round(y) }])
    await prova.foto('0-pinta') // janela escondida so entrega o movimento quando desenha
  }
  const clicar = async (el) => {
    const c = el.getBoundingClientRect()
    const p = { x: Math.round(c.left + c.width / 2), y: Math.round(c.top + c.height / 2) }
    await prova.eventos([{ type: 'mouseMove', ...p }, { type: 'mouseDown', ...p, button: 'left', clickCount: 1 }, { type: 'mouseUp', ...p, button: 'left', clickCount: 1 }])
    await espera(200)
  }
  const recolhida = () => !!q('.barra-ferramentas.barra-recolhida')
  const visivel = () => getComputedStyle(q('.barra-conteudo')).visibility === 'visible'
  const escolher = async (jeito, foto) => {
    tecla(',', true)
    await espera(250)
    todos('.config-item').find((b) => b.textContent.includes('Meu espaço')).click()
    await espera(200)
    q(`[data-barra="${jeito}"]`).click()
    await espera(200)
    if (foto) await prova.foto(foto)
    tecla('Escape', false)
    await espera(300)
  }

  await ate(() => !!q('.barra-ferramentas') && !!q('[data-quadro="t1"]'), 100)
  await espera(1000)
  if (prova.dados.opcoes.includes('escuro')) {
    const b = (texto) => todos('button, [role="radio"]').find((x) => x.textContent.trim() === texto)
    tecla(',', true)
    await espera(300)
    b('Aparência').click()
    await espera(200)
    b('Escuro').click()
    await espera(200)
    tecla('Escape', false)
    await espera(300)
  }
  certo('deFabricaFixa', !recolhida() && !q('.barra-setinha') && visivel())

  await mouse(900, 500)
  await escolher('recolhe', '1-ajustes')
  certo('guardou', (await window.lousa.preferencias.ler()).valores['lousa.barra'] === 'recolhe')
  certo('recolheu', await ate(() => recolhida() && !visivel()))
  const seta = q('.barra-setinha').getBoundingClientRect()
  certo('setinhaNaBorda', Math.round(seta.left) === 0 && seta.width === 20)
  certo('soASetinhaContaPorCima', !q('.barra-ferramentas').hasAttribute('data-sobre-lousa') && q('.barra-setinha').hasAttribute('data-sobre-lousa'))
  // o que era barra agora e lousa: o clique chega nela
  certo('lousaLivre', !q('.barra-ferramentas').contains(document.elementFromPoint(38, 130)))
  await prova.foto('2-setinha')

  await mouse(8, seta.top + 30)
  certo('abreAoEncostar', await ate(() => !recolhida() && visivel()))
  await mouse(1, seta.top + 40)
  await espera(900)
  certo('ficaAbertaNaBorda', !recolhida())
  await mouse(38, seta.top + 30)
  await espera(900)
  certo('ficaAbertaEmCimaDela', !recolhida())
  await prova.foto('3-aberta')
  await mouse(900, 500)
  certo('recolheAoSair', await ate(recolhida))

  // a caixa da forma aberta segura a barra; escolher solta
  await mouse(8, seta.top + 30)
  await ate(() => !recolhida())
  await espera(250)
  await clicar(q('[data-ferramenta="forma"]'))
  await mouse(900, 500)
  await espera(900)
  certo('caixaDaFormaSegura', !!q('.escolha-forma') && !recolhida())
  q('.escolha-forma-item[data-forma="retangulo"]').click()
  certo('escolheuRecolhe', (await ate(recolhida)) && !!q('.camada-desenho'))
  tecla('Escape', false)
  await espera(200)

  // gaveta aberta tambem segura (e dela que se fecha)
  await mouse(8, seta.top + 30)
  await ate(() => !recolhida())
  await espera(250)
  await clicar(q('[data-gaveta-botao="quadros"]'))
  await mouse(900, 500)
  await espera(900)
  certo('gavetaSegura', !!q('aside.gaveta:not([hidden])') && !recolhida())
  await prova.foto('4-gaveta')
  q('[data-gaveta-botao="quadros"]').click()
  certo('fechouAGavetaRecolhe', await ate(recolhida))

  // teclado: o foco na setinha abre
  // a janela escondida nao tem foco: o Chromium guarda o elemento ativo mas nao avisa; o aviso vai a mao
  r.janelaComFoco = document.hasFocus()
  const avisar = (tipo) => r.janelaComFoco || q('.barra-setinha').dispatchEvent(new FocusEvent(tipo, { bubbles: true }))
  q('.barra-setinha').focus()
  r.elementoAtivo = document.activeElement === q('.barra-setinha')
  avisar('focusin')
  certo('focoAbre', await ate(() => !recolhida()))
  document.activeElement.blur()
  avisar('focusout')
  certo('semFocoRecolhe', await ate(recolhida))

  // o olho do mapa leva a setinha junto
  q('.minimapa-olho').click()
  await espera(300)
  certo('telaLimpaSemSetinha', !q('.barra-setinha'))
  q('.minimapa-olho').click()
  await espera(300)

  await escolher('fixa')
  certo('voltouFixa', !recolhida() && !q('.barra-setinha') && visivel())
  r.ok = r.erros.length === 0
  return r
})()
