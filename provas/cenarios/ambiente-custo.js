// estado: casa
// opcoes: brilho seis
// Fatia 54: esconder os botoes deixa a tela mais leve? Rode: ambiente-custo brilho seis. Alterna A (tudo) e B (tela limpa) em seis
// pares, trocando quem comeca, para o aquecimento nao favorecer um lado. A janela escondida nao mede a placa de video.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const r = {}
  for (let i = 0; i < 200 && document.querySelectorAll('.xterm-rows').length < 6; i++) await espera(100)
  await espera(2500)
  for (const n of document.querySelectorAll('[data-quadro]')) await prova.ipc('terminais:estado', { terminalId: n.dataset.quadro, aviso: { estado: 'trabalhando' } })
  const mediana = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)]
  const umaCasa = (n) => Math.round(n * 10) / 10
  const volta = () => new Promise((ok) => setTimeout(ok, 0))
  let longas = 0
  new PerformanceObserver((l) => l.getEntries().forEach((e) => (longas += e.duration))).observe({ entryTypes: ['longtask'] })
  const limpa = () => q('.minimapa-olho').getAttribute('aria-pressed') === 'true'
  const por = async (quer) => {
    if (limpa() !== quer) q('.minimapa-olho').click()
    await espera(500)
  }
  const pane = q('.react-flow__pane')
  const medir = async () => {
    longas = 0
    // zoom pela roda: a lousa inteira se redesenha (e o numero do zoom tambem)
    const passos = []
    for (let i = 0; i < 60; i++) {
      const t = performance.now()
      pane.dispatchEvent(new WheelEvent('wheel', { deltaY: i % 2 ? 40 : -40, ctrlKey: true, clientX: 700, clientY: 60, bubbles: true, cancelable: true }))
      await volta()
      void document.body.offsetHeight
      passos.push(performance.now() - t)
    }
    // avisos dos agentes chegando: contadores e lista de avisos se refazem
    const avisos = []
    const quadros = [...document.querySelectorAll('[data-quadro]')]
    for (let i = 0; i < 24; i++) {
      const t = performance.now()
      await prova.ipc('terminais:estado', { terminalId: quadros[i % quadros.length].dataset.quadro, aviso: { estado: i % 2 ? 'trabalhando' : 'terminou' } })
      await volta()
      avisos.push(performance.now() - t)
    }
    return { zoom: mediana(passos), zoomTotal: passos.reduce((a, b) => a + b, 0), travadas: longas, elementos: document.querySelectorAll('*').length, animacoes: document.getAnimations().filter((a) => a.playState === 'running').length }
  }
  const lado = { tudo: [], limpa: [] }
  await medir() // aquece
  for (let i = 0; i < 6; i++)
    for (const quer of i % 2 ? [true, false] : [false, true]) {
      await por(quer)
      lado[quer ? 'limpa' : 'tudo'].push(await medir())
    }
  for (const nome of ['tudo', 'limpa'])
    r[nome] = Object.fromEntries(Object.keys(lado[nome][0]).map((k) => [k, { mediana: umaCasa(mediana(lado[nome].map((m) => m[k]))), rodadas: lado[nome].map((m) => umaCasa(m[k])) }]))
  r.ok = r.tudo.elementos.mediana > r.limpa.elementos.mediana
  return r
})()
