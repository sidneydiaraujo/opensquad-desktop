// estado: casa
// Fatia 50: quanto a tela demora para trocar seta e mao, para aguentar 30 cliques seguidos e para arrastar a lousa, com os
// seis quadros da opcoes `brilho seis` (rode: fluidez brilho seis). A janela escondida desenha a 1 quadro por segundo: mede-se o tempo da tela ocupada, sem a placa de video.
;(async () => {
  const { espera } = prova
  const r = {}
  const q = (s) => document.querySelector(s)
  for (let i = 0; i < 200 && document.querySelectorAll('.xterm-rows').length < 6; i++) await espera(100)
  await espera(2500)
  for (const n of document.querySelectorAll('[data-quadro]')) await prova.ipc('terminais:estado', { terminalId: n.dataset.quadro, aviso: { estado: 'trabalhando' } })
  r.quadros = document.querySelectorAll('[data-quadro]').length
  // a tela terminou o que tinha para fazer: duas voltas do relogio
  const proximoQuadro = async () => {
    void document.body.offsetHeight
    await new Promise((ok) => setTimeout(ok, 0))
    await new Promise((ok) => setTimeout(ok, 0))
  }
  const mediana = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)]
  const longas = []
  new PerformanceObserver((l) => l.getEntries().forEach((e) => longas.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] })
  const botao = (nome) => q(`.barra-ferramentas-botao[data-ferramenta="${nome}"]`)
  r.ferramentas = [...document.querySelectorAll('[data-ferramenta]')].map((b) => b.dataset.ferramenta)
  const [a, b] = r.ferramentas.filter((n) => /mover|selecionar|mao|seta/.test(n))
  const trocar = async (nome) => {
    const t = performance.now()
    botao(nome).click()
    const sincrono = performance.now() - t
    await proximoQuadro()
    return { sincrono, pintou: performance.now() - t }
  }
  const trocas = []
  for (let i = 0; i < 20; i++) trocas.push(await trocar(i % 2 ? a : b))
  r.trocaMs = { mediana: Math.round(mediana(trocas.map((t) => t.pintou))), pior: Math.round(Math.max(...trocas.map((t) => t.pintou))), sincrono: Math.round(mediana(trocas.map((t) => t.sincrono))) }
  r.travadasNaTroca = longas.splice(0)

  // 30 cliques seguidos em quadros diferentes
  const alvos = [...document.querySelectorAll('[data-quadro] .cabecalho-quadro')].map((n) => n.getBoundingClientRect()).filter((c) => c.left > 80 && c.top > 80 && c.left < innerWidth - 60 && c.top < innerHeight - 40)
  r.alvos = alvos.length
  const t = performance.now()
  for (let i = 0; i < 30; i++) {
    const c = alvos[i % alvos.length]
    const p = { x: Math.round(c.left + 14), y: Math.round(c.top + 10), button: 'left', clickCount: 1 }
    await prova.eventos([{ type: 'mouseDown', ...p }, { type: 'mouseUp', ...p }])
  }
  await proximoQuadro()
  r.trintaCliquesMs = Math.round(performance.now() - t)
  r.travadasNosCliques = longas.splice(0)

  // arrastar a lousa: intervalo entre quadros de animacao
  if (b) botao(a.includes('mover') || a.includes('mao') ? a : b).click()
  await espera(200)
  const pontos = []
  for (let x = innerWidth - 40; x > 400; x -= 60) for (let y = 120; y < innerHeight - 20; y += 40) pontos.push({ x, y })
  const pane = pontos.find(({ x, y }) => document.elementFromPoint(x, y)?.classList.contains('react-flow__pane'))
  const intervalos = []
  let ultimo = performance.now()
  const relogio = setInterval(() => {
    const agora = performance.now()
    intervalos.push(agora - ultimo)
    ultimo = agora
  }, 4)
  const antes = q('.react-flow__viewport').style.transform
  await prova.eventos([{ type: 'mouseMove', ...pane }, { type: 'mouseDown', ...pane, button: 'left', clickCount: 1 }])
  for (let i = 1; i <= 60; i++) await prova.eventos([{ type: 'mouseMove', x: pane.x - i * 5, y: pane.y + (i % 2), modifiers: ['leftButtonDown'] }])
  await prova.eventos([{ type: 'mouseUp', x: pane.x - 300, y: pane.y, button: 'left', clickCount: 1 }])
  await espera(1200) // o ultimo movimento so chega no proximo desenho
  clearInterval(relogio)
  r.arrastou = antes !== q('.react-flow__viewport').style.transform
  const ordenados = intervalos.slice(1).sort((x, y) => x - y)
  r.arraste = { quadros: ordenados.length, mediana: Math.round(mediana(ordenados)), p95: Math.round(ordenados[Math.floor(ordenados.length * 0.95)]), pior: Math.round(ordenados.at(-1)) }
  r.travadasNoArraste = longas.splice(0)
  await prova.foto('1-fim')
  r.ok = r.trocaMs.pior < 100 && r.arrastou && r.arraste.p95 < 33
  return r
})()
