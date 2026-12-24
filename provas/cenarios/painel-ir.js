// estado: time
// opcoes: sem-claude dormindo escuro
// D111: no painel da ilha, o clique em qualquer parte do cartao leva ao quadro, nas tres colunas; o que dorme segue dormindo.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const r = { erros: [] }
  const certo = (nome, ok) => {
    r[nome] = ok
    if (!ok) r.erros.push(nome)
  }
  const ate = async (condicao, vezes = 60) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(100)
    return !!condicao()
  }
  const aviso = async (id, estado) => {
    await prova.ipc('terminais:estado', { terminalId: id, aviso: { estado } })
    await espera(300)
  }
  const botao = (texto) => [...document.querySelectorAll('button, [role="radio"]')].find((b) => b.textContent.trim() === texto)
  await ate(() => document.querySelectorAll('.react-flow__node').length >= 4, 300)
  await espera(1500)
  if (prova.dados.opcoes.includes('escuro')) {
    q('.topo-engrenagem').click()
    await espera(300)
    botao('Aparência').click()
    await espera(200)
    botao('Escuro').click()
    await espera(200)
    q('.config-fechar').click()
    await espera(300)
  }
  await aviso('a1', 'trabalhando')
  await aviso('a3', 'esperando')
  const abrir = async () => {
    if (!q('.ilha-painel')) q('.ilha-abrir').click()
    await ate(() => q('.ilha-painel'))
    await espera(200)
  }
  const vista = () => q('.react-flow__viewport').style.transform
  /** O meio do quadro esta perto do meio da tela? */
  const noMeio = (id) => {
    const c = q(`.react-flow__node[data-id="${id}"]`).getBoundingClientRect()
    return Math.abs(c.left + c.width / 2 - innerWidth / 2) < 60 && Math.abs(c.top + c.height / 2 - innerHeight / 2) < 80
  }
  const irPeloCartao = async (id, coluna) => {
    await abrir()
    const cartao = q(`.${coluna} [data-quadro-ilha="${id}"]`)
    if (!cartao) return certo(`${id}NaColuna`, false)
    const antes = vista()
    // no canto esquerdo do cartao, em cima da bolinha da conta: longe do "Responder" e do "Ver"
    const c = cartao.getBoundingClientRect()
    const p = { x: Math.round(c.left + 16), y: Math.round(c.top + c.height / 2) }
    await prova.eventos([{ type: 'mouseMove', ...p }])
    await espera(200)
    await prova.foto(`${id}-${coluna}`)
    await prova.eventos([{ type: 'mouseDown', ...p, button: 'left', clickCount: 1 }, { type: 'mouseUp', ...p, button: 'left', clickCount: 1 }])
    const foi = await ate(() => vista() !== antes && noMeio(id))
    certo(`${id}Levou`, foi)
    certo(`${id}FechouOPainel`, !q('.ilha-painel'))
  }
  await irPeloCartao('a1', 'ilha-col-trab')
  await irPeloCartao('a3', 'ilha-col-esp')
  await irPeloCartao('a2', 'ilha-col-ok')
  certo('a2SegueDormindo', !!q('[data-quadro="a2"] .quadro-dormindo'))
  await prova.foto('a2-chegou')
  await aviso('a3', 'trabalhando')
  await aviso('a3', 'terminou')
  await irPeloCartao('a3', 'ilha-col-ok')
  // pelo teclado: o foco para no cartao e o Enter leva
  await abrir()
  const pelaTecla = q('[data-quadro-ilha="a1"]')
  pelaTecla.focus()
  certo('focoNoCartao', document.activeElement === pelaTecla && pelaTecla.tagName === 'BUTTON')
  r.ok = r.erros.length === 0
  return r
})()
