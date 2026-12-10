// estado: casa
// Fatia 37 (T37.5): a lousa com 300 blocos (200 sticky, 60 forma, 40 texto) e os quadros trabalhando.
// Mede: arraste de 1 e de 20, pan/zoom, eco com o t2 jorrando, ida e volta do `aplicar`, memoria (gravacao: log do main).
// Opcoes: `brilho` (5 quadros trabalhando, como desempenho), `seis` (um sexto terminal), `mil` (1000 blocos;
// so imprime, nao reprova), `base` (40 blocos: a linha de base do custo fixo de agarrar). Metas (D77): tempo entre
// batidas do relogio de 4 ms (ver `medir`): arraste de 1 e de 20 p95 < 17 ms; arraste de 20 maior < 100 ms (agarrar
// custa ~65-80 ms fixos, igual com 40 blocos); pan/zoom p95 < 33 ms; eco p95 < 50 ms; ida e volta p95 < 20 ms;
// gravacao < 30 ms. `conectores` (T39.7): 250 conectores, 20 deles bloco -> quadro. `frame`: um frame com 20 blocos
// dentro; mede o arraste dele pelo titulo (metas do arraste de 20).
;(async () => {
  const { espera } = prova
  const opcoes = prova.dados.opcoes
  const mil = opcoes.includes('mil')
  const r = {}
  const lousa = window.lousa
  const q = (s) => document.querySelector(s)
  const ate = async (condicao, vezes = 60) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return !!condicao()
  }
  const p = (lista, f) => {
    const o = [...lista].sort((a, b) => a - b)
    return o.length ? +o[Math.min(o.length - 1, Math.floor(f * o.length))].toFixed(1) : null
  }
  const zoomAtual = () => Number(q('.react-flow__viewport').style.transform.match(/scale\(([\d.]+)\)/)?.[1])
  let s = 37
  const sorteio = () => {
    s |= 0
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const escolhe = (l) => l[Math.floor(sorteio() * l.length)]
  const CORES = ['amarelo', 'laranja', 'rosa', 'azul', 'verde', 'cinza', 'roxo']
  const FORMAS = ['retangulo', 'arredondado', 'elipse', 'losango', 'cilindro', 'hexagono', 'paralelogramo']

  await ate(() => q('[data-quadro="t1"] .xterm-rows'), 120)
  if (opcoes.includes('brilho')) {
    const ids = [...document.querySelectorAll('[data-quadro]')].map((n) => n.dataset.quadro)
    for (const terminalId of ids) await prova.ipc('terminais:estado', { terminalId, aviso: { estado: 'trabalhando' } })
  }
  r.quadros = document.querySelectorAll('[data-quadro]').length

  // 1. limpar e criar
  const atual = (await lousa.blocos.listar()).doc
  if (atual.blocos.length) await lousa.blocos.aplicar([{ op: 'remover', ids: atual.blocos.map((b) => b.id) }])
  const total = mil ? 1000 : opcoes.includes('base') ? 40 : 300
  const nSticky = Math.round(total * (2 / 3))
  const nForma = Math.round(total * 0.2)
  const blocos = []
  for (let i = 0; i < total; i++) {
    const coluna = i % 25
    const linha = Math.floor(i / 25)
    const base = {
      id: `b_prova${i}`,
      caixa: { x: 40 + coluna * 260, y: 480 + linha * 240, largura: 200, altura: 200 },
      z: i,
      rev: 0,
      origem: { de: 'usuario' },
    }
    if (i < nSticky) blocos.push({ ...base, tipo: 'sticky', texto: `Ideia ${i}: ${'palavra '.repeat(1 + Math.floor(sorteio() * 8))}`, cor: escolhe(CORES) })
    else if (i < nSticky + nForma)
      blocos.push({ ...base, caixa: { ...base.caixa, largura: 220, altura: 140 }, tipo: 'forma', forma: escolhe(FORMAS), texto: `Etapa ${i}`, cor: escolhe(CORES), borda: 'cinza' })
    else blocos.push({ ...base, caixa: { ...base.caixa, largura: 280, altura: 60 }, tipo: 'texto', texto: `# Titulo ${i}\n- item **forte** ${i}\n- outro item`, tamanho: 'm' })
  }
  const t0 = performance.now()
  for (let i = 0; i < blocos.length; i += 200) {
    const res = await lousa.blocos.aplicar(blocos.slice(i, i + 200).map((bloco) => ({ op: 'criar', bloco })))
    if (res.recusadas.length) r.recusadasNaCriacao = (r.recusadasNaCriacao ?? 0) + res.recusadas.length
  }
  r.criar_ms = Math.round(performance.now() - t0)
  if (opcoes.includes('conectores')) {
    const lig = []
    for (let i = 0; i < 250; i++) {
      const de = Math.floor(sorteio() * total)
      const para = i < 20 ? { tipo: 'quadro', id: i % 2 ? 't1' : 't2' } : { tipo: 'bloco', id: `b_prova${(de + 1 + Math.floor(sorteio() * (total - 1))) % total}` }
      lig.push({ op: 'ligar', conector: { id: `c_prova${i}`, de: { tipo: 'bloco', id: `b_prova${de}` }, para, cor: escolhe(CORES), estilo: escolhe(['curvo', 'reto', 'cotovelo']), traco: 'cheio', setas: 'fim', origem: { de: 'usuario' } } })
    }
    for (let i = 0; i < lig.length; i += 200) {
      const res = await lousa.blocos.aplicar(lig.slice(i, i + 200))
      if (res.recusadas.length) r.recusadasNaLigacao = (r.recusadasNaLigacao ?? 0) + res.recusadas.length
    }
    r.conectoresNoMain = (await lousa.blocos.listar()).doc.conectores.length
  }
  r.noMain = (await lousa.blocos.listar()).doc.blocos.length
  r.naTela = await ate(() => document.querySelectorAll('.react-flow__node-bloco').length >= Math.min(60, total), 60)
  await espera(1500)
  r.blocosNoDom = document.querySelectorAll('.react-flow__node-bloco').length
  r.zoomInicial = zoomAtual()
  await prova.foto('1-blocos')

  // Janela escondida: o rAF cai para ~1 quadro por segundo. Mede-se o relogio de 4 ms: intervalo > ~5 ms = tarefa
  // principal ocupada (eventos, React, layout), sem pintura nem GPU: e um piso do tempo de quadro.
  const medir = async (acao) => {
    const dts = [], horas = []
    let ultimo = performance.now()
    const relogio = setInterval(() => {
      const agora = performance.now()
      dts.push(agora - ultimo)
      horas.push(agora)
      ultimo = agora
    }, 4)
    await espera(300)
    dts.length = 0
    horas.length = 0
    ultimo = performance.now()
    // onde o tempo foi: tarefas longas (> 50 ms) e a hora de cada evento do mouse, contadas do inicio da acao
    const inicio = performance.now()
    const longas = []
    const obs = new PerformanceObserver((l) => { for (const e of l.getEntries()) longas.push([Math.round(e.startTime - inicio), Math.round(e.duration)]) })
    obs.observe({ type: 'longtask' })
    const marcas = []
    const marca = (e) => marcas.push(`${e.type.replace('pointer', '')}@${Math.round(performance.now() - inicio)}`)
    for (const t of ['pointerdown', 'pointerup']) addEventListener(t, marca, true)
    await acao()
    const fimAcao = Math.round(performance.now() - inicio)
    clearInterval(relogio)
    await espera(100)
    obs.disconnect()
    for (const t of ['pointerdown', 'pointerup']) removeEventListener(t, marca, true)
    // os 3 maiores intervalos e a hora em que terminaram
    const picos = dts.map((dt, i) => [Math.round(horas[i] - inicio), Math.round(dt)]).sort((a, b) => b[1] - a[1]).slice(0, 3)
    dts.detalhe = { fimAcao, longas: longas.filter(([ini]) => ini >= -50), marcas, picos }
    return dts
  }
  const livre = () => {
    for (const [x, y] of [[innerWidth - 40, innerHeight - 240], [innerWidth - 40, 300], [innerWidth / 2, innerHeight - 20], [innerWidth - 40, 120]]) {
      if (document.elementFromPoint(x, y)?.classList.contains('react-flow__pane')) return { x: Math.round(x), y: Math.round(y) }
    }
    return null
  }
  // Dois pontos por bloco, lidos na hora (a vista pode ter se mexido): o canto (5, 5) arrasta; o centro seleciona.
  const pontoDe = (no, onde) => {
    const b = no.getBoundingClientRect()
    return onde === 'centro' ? { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) } : { x: Math.round(b.left + 5), y: Math.round(b.top + 5) }
  }
  const pegaNo = (no, onde) => {
    const { x, y } = pontoDe(no, onde)
    const alvo = document.elementFromPoint(x, y)
    return !!alvo && alvo.closest('.react-flow__node-bloco') === no && !alvo.closest('.nodrag')
  }
  // um ponto do bloco que o mouse pega (linhas de conector passam por cima dos blocos e tomam o clique): centro primeiro
  const livreDe = (no) => {
    const b = no.getBoundingClientRect()
    for (const [fx, fy] of [[0.5, 0.5], [0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75], [0.5, 0.2], [0.5, 0.8], [0.2, 0.5], [0.8, 0.5]]) {
      const x = Math.round(b.left + b.width * fx)
      const y = Math.round(b.top + b.height * fy)
      const alvo = document.elementFromPoint(x, y)
      if (alvo && alvo.closest('.react-flow__node-bloco') === no && !alvo.closest('.nodrag')) return { x, y }
    }
    return null
  }
  const visiveis = (serve = (no) => pegaNo(no, 'centro') && pegaNo(no, 'canto')) => [...document.querySelectorAll('.react-flow__node-bloco')].filter((no) => {
    const b = no.getBoundingClientRect()
    return !(b.top < 110 || b.bottom > innerHeight - 10 || b.left < 10 || b.right > innerWidth - 10 || b.width < 30) && serve(no)
  }).map((no) => no.dataset.id)
  const noDe = (id) => q(`.react-flow__node-bloco[data-id="${id}"]`)
  const arrastar = async (de, passos, passo) => {
    const mov = Array.from({ length: passos }, (_, k) => ({ type: 'mouseMove', x: de.x + (k + 1) * passo, y: de.y + (k + 1) * (passo / 2), button: 'left' }))
    await prova.eventos([{ type: 'mouseMove', x: de.x, y: de.y }, { type: 'mouseDown', x: de.x, y: de.y, button: 'left', clickCount: 1 }, ...mov, { type: 'mouseUp', x: de.x + passos * passo, y: de.y + (passos * passo) / 2, button: 'left', clickCount: 1 }])
  }
  const caixaNoMain = async (ids) => {
    const doc = (await lousa.blocos.listar()).doc
    return Object.fromEntries(ids.map((id) => [id, doc.blocos.find((b) => b.id === id)?.caixa]))
  }

  // 2. arraste de 1 bloco
  const vis1 = visiveis()
  r.visiveisParaArrastar = vis1.length
  if (vis1[0]) {
    const alvo = { id: vis1[0], ...pontoDe(noDe(vis1[0]), 'canto') }
    const antes = (await caixaNoMain([alvo.id]))[alvo.id]
    const dts = await medir(() => arrastar(alvo, 30, 8))
    await espera(900)
    const depois = (await caixaNoMain([alvo.id]))[alvo.id]
    r.arraste1 = { quadros: dts.length, p95_ms: p(dts, 0.95), maior_ms: p(dts, 1), salvo: !!antes && !!depois && depois.x > antes.x, ...dts.detalhe }
  }

  await prova.foto('1b-depois-arraste1')

  // 3. pan/zoom: roda com Ctrl (deltaY negativo afasta, 20 passos), arrasta o fundo e aproxima um pouco
  const ponto = livre()
  r.pontoLivre = ponto
  if (ponto) {
    const roda = (dy) => ({ type: 'mouseWheel', x: ponto.x, y: ponto.y, deltaX: 0, deltaY: dy, modifiers: ['control'] })
    const dts = await medir(async () => {
      await prova.eventos(Array.from({ length: 20 }, () => roda(-40)))
      r.zoomEtapas = [zoomAtual()]
      const pan = Array.from({ length: 20 }, (_, k) => ({ type: 'mouseMove', x: ponto.x - (k + 1) * 6, y: ponto.y - (k + 1) * 3, button: 'left' }))
      await prova.eventos([{ type: 'mouseDown', x: ponto.x, y: ponto.y, button: 'left', clickCount: 1 }, ...pan, { type: 'mouseUp', x: ponto.x - 120, y: ponto.y - 60, button: 'left', clickCount: 1 }])
      r.zoomEtapas.push(zoomAtual())
      await prova.eventos(Array.from({ length: 8 }, () => roda(25)))
    })
    r.zoomDepois = zoomAtual()
    r.panZoom = { quadros: dts.length, p95_ms: p(dts, 0.95), maior_ms: p(dts, 1) }
    await prova.foto('2-panzoom')
  }

  // 4. arraste de 20 blocos (Ctrl+clique em 20 e arrasta um); antes afasta ate sobrar blocos na tela.
  for (let i = 0; i < 8 && zoomAtual() > 0.35; i++) {
    q('.react-flow__controls-zoomout')?.click()
    await espera(500)
  }
  r.zoomPara20 = zoomAtual()
  // O zoom gira em torno do centro da lousa, que desde o F7/F8 comeca no canto da tela: a grade fica embaixo, na direita,
  // sob o minimapa. Leva a grade para o meio com o botao do meio, um movimento por quadro (como a mao de uma pessoa).
  for (let volta = 0; volta < 4; volta++) {
    const b0 = noDe('b_prova0')?.getBoundingClientRect()
    const dx = b0 ? Math.max(-600, Math.min(600, Math.round(150 - b0.left))) : 0
    const dy = b0 ? Math.max(-400, Math.min(400, Math.round(300 - b0.top))) : 0
    const ini = [[dx < 0 ? 800 : 300, dy < 0 ? 620 : 250], [dx < 0 ? 800 : 300, 200], [300, 700]].map(([x, y]) => ({ x, y }))
      .find(({ x, y }) => document.elementFromPoint(x, y)?.classList.contains('react-flow__pane'))
    if ((Math.abs(dx) < 15 && Math.abs(dy) < 15) || !ini) break
    await prova.eventos([{ type: 'mouseMove', ...ini }, { type: 'mouseDown', ...ini, button: 'middle', clickCount: 1 }])
    for (let k = 1; k <= 10; k++) {
      await prova.eventos([{ type: 'mouseMove', x: ini.x + Math.round((dx * k) / 10), y: ini.y + Math.round((dy * k) / 10), button: 'middle' }])
      await espera(30)
    }
    await prova.eventos([{ type: 'mouseUp', x: ini.x + dx, y: ini.y + dy, button: 'middle', clickCount: 1 }])
    await espera(500)
  }
  await prova.foto('2b-afastado')
  await prova.eventos([{ type: 'mouseDown', x: ponto?.x ?? 5, y: ponto?.y ?? 5, button: 'left', clickCount: 1 }, { type: 'mouseUp', x: ponto?.x ?? 5, y: ponto?.y ?? 5, button: 'left', clickCount: 1 }])
  const vis20 = visiveis((no) => !!livreDe(no))
  r.visiveisPara20 = vis20.length
  // multiselecao so pela tecla Control apertada (keydown); o selecionado sobe de camada: so clica se o centro e dele.
  await prova.eventos([{ type: 'keyDown', keyCode: 'Control' }])
  let marcados = 0
  for (const id of vis20) {
    if (marcados >= 20) break
    const b = livreDe(noDe(id))
    if (!b) continue
    marcados++
    await prova.eventos([
      { type: 'mouseMove', x: b.x, y: b.y },
      { type: 'mouseDown', x: b.x, y: b.y, button: 'left', clickCount: 1 },
      { type: 'mouseUp', x: b.x, y: b.y, button: 'left', clickCount: 1 },
    ])
  }
  await prova.eventos([{ type: 'keyUp', keyCode: 'Control' }])
  await espera(300)
  await prova.foto('2c-selecionados')
  r.selecionados = document.querySelectorAll('.react-flow__node-bloco.selected').length
  if (r.selecionados >= 2) {
    const ids = [...document.querySelectorAll('.react-flow__node-bloco.selected')].map((n) => n.dataset.id)
    const antes = await caixaNoMain(ids)
    // selecionado, o canto tem as alcas de redimensionar: agarra pelo centro
    const ponta = ids.map((id) => ({ id, ...livreDe(noDe(id)) })).find((o) => o.x !== undefined) ?? { id: ids[0], ...pontoDe(noDe(ids[0]), 'centro') }
    const dts = await medir(() => arrastar(ponta, 30, 8))
    await espera(900)
    const depois = await caixaNoMain(ids)
    const moveram = ids.filter((id) => antes[id] && depois[id] && depois[id].x > antes[id].x).length
    r.arraste20 = { quadros: dts.length, p95_ms: p(dts, 0.95), maior_ms: p(dts, 1), movidosESalvos: moveram, ...dts.detalhe }
    await prova.foto('3-arraste20')
  }

  // 4b. arraste de um frame com 20 blocos dentro (linhas 2 e 3, 10 colunas); os blocos voltam ao lugar de criacao antes
  if (opcoes.includes('frame') && !mil) {
    const dentro = [2, 3].flatMap((l) => Array.from({ length: 10 }, (_, c) => blocos[l * 25 + c]))
    await lousa.blocos.aplicar([{ op: 'mover', caixas: dentro.map((b) => ({ id: b.id, caixa: b.caixa })) }])
    const aprumo = livre()
    if (aprumo) await prova.eventos([{ type: 'mouseDown', x: aprumo.x, y: aprumo.y, button: 'left', clickCount: 1 }, { type: 'mouseUp', x: aprumo.x, y: aprumo.y, button: 'left', clickCount: 1 }])
    await lousa.blocos.aplicar([{ op: 'criar', bloco: { id: 'f_prova', tipo: 'frame', titulo: 'Frame de prova', cor: 'azul', z: -1, rev: 0, origem: { de: 'usuario' }, caixa: { x: 20, y: 480 + 2 * 240 - 20, largura: 2600, altura: 480 } } }])
    await ate(() => q('.react-flow__node[data-id="f_prova"] .bloco-frame-titulo'), 20)
    await espera(800)
    const tit = q('.react-flow__node[data-id="f_prova"] .bloco-frame-titulo')?.getBoundingClientRect()
    const de = tit && { x: Math.round(tit.left + tit.width / 2), y: Math.round(tit.top + tit.height / 2) }
    r.frameTituloVisivel = !!de && de.x > 10 && de.x < innerWidth - 10 && de.y > 110 && de.y < innerHeight - 10 && !!document.elementFromPoint(de.x, de.y)?.closest('.bloco-frame-titulo')
    if (r.frameTituloVisivel) {
      const ids = dentro.map((b) => b.id)
      const antes = await caixaNoMain(['f_prova', ...ids])
      const [, tx, , k] = q('.react-flow__viewport').style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/).map(Number)
      const base = q('.react-flow').getBoundingClientRect()
      // a tela tem de bater com o documento (posicao devolvida por `mover` de fora precisa aparecer)
      const telaMenosDoc = ids.map((id) => `${id}:${Math.round((noDe(id).getBoundingClientRect().left - base.left - tx) / k - antes[id].x)}`).filter((t) => !t.endsWith(':0'))
      r.telaBateComDoc = telaMenosDoc.length === 0
      const dts = await medir(() => arrastar(de, 30, 8))
      await espera(900)
      const depois = await caixaNoMain(['f_prova', ...ids])
      const dx = depois.f_prova.x - antes.f_prova.x
      const iguais = ids.filter((id) => Math.abs(depois[id].x - antes[id].x - dx) < 0.01 && Math.abs(depois[id].y - antes[id].y - (depois.f_prova.y - antes.f_prova.y)) < 0.01).length
      r.arrasteFrame = { quadros: dts.length, p95_ms: p(dts, 0.95), maior_ms: p(dts, 1), andou: dx, acompanharam: iguais, ...dts.detalhe }
      await prova.foto('3b-arraste-frame')
    }
  }

  // 5. eco da tecla no t1 com o t2 jorrando
  const saida = { t1: '' }
  const desligaDados = lousa.terminais.aoDados((id, d) => {
    if (id === 't1') saida.t1 = (saida.t1 + d).slice(-2000)
  })
  await lousa.terminais.escrever('t2', "1..1300 | % { 'y' * 1000 }; while ($true) { 'z' * 60; Start-Sleep -Milliseconds 5 }\r")
  await espera(8000)
  const latencias = []
  let esperando = null
  const desligaEco = lousa.terminais.aoDados((id, d) => {
    if (id !== 't1' || !esperando || !d.includes(esperando.c)) return
    latencias.push(performance.now() - esperando.t)
    esperando = null
  })
  const letras = 'qwertyuiopasdfghjklzxcvbnm'
  for (let i = 0; i < 40; i++) {
    esperando = { c: letras[i % letras.length], t: performance.now() }
    await lousa.terminais.escrever('t1', esperando.c)
    for (let k = 0; k < 200 && esperando; k++) await espera(5)
    if (esperando) latencias.push(1000)
    esperando = null
    await espera(250)
  }
  desligaEco()
  desligaDados()
  r.eco = { amostras: latencias.length, mediana_ms: p(latencias, 0.5), p95_ms: p(latencias, 0.95), pior_ms: p(latencias, 1) }

  // 6. ida e volta do aplicar (mover um bloco, ainda com o t2 jorrando)
  const idaVolta = []
  const alvo = (await lousa.blocos.listar()).doc.blocos[0]
  for (let i = 0; i < 40; i++) {
    const c = { ...alvo.caixa, x: alvo.caixa.x + i + 1 }
    const t = performance.now()
    await lousa.blocos.aplicar([{ op: 'mover', caixas: [{ id: alvo.id, caixa: c }] }])
    idaVolta.push(performance.now() - t)
    await espera(30)
  }
  r.idaVolta = { amostras: idaVolta.length, mediana_ms: p(idaVolta, 0.5), p95_ms: p(idaVolta, 0.95), pior_ms: p(idaVolta, 1) }
  await lousa.terminais.escrever('t2', '\x03')
  await espera(1200)

  const mem = performance.memory?.usedJSHeapSize
  r.memoria_MB = mem ? Math.round(mem / 1048576) : null
  r.total = total

  const m = (v, meta) => v !== null && v !== undefined && v < meta
  r.metas = {
    arraste1: m(r.arraste1?.p95_ms, 17),
    arraste20: m(r.arraste20?.p95_ms, 17) && m(r.arraste20?.maior_ms, 100),
    panZoom: m(r.panZoom?.p95_ms, 33),
    eco: m(r.eco.p95_ms, 50),
    idaVolta: m(r.idaVolta.p95_ms, 20),
  }
  if (opcoes.includes('frame')) r.metas.arrasteFrame = m(r.arrasteFrame?.p95_ms, 17) && m(r.arrasteFrame?.maior_ms, 100)
  const mecanica = r.noMain === total && r.naTela && !!r.arraste1?.salvo && r.selecionados >= 20 && r.arraste20?.movidosESalvos >= 20 &&
    (!opcoes.includes('conectores') || r.conectoresNoMain === 250) &&
    (!opcoes.includes('frame') || (r.telaBateComDoc && r.arrasteFrame?.andou > 0 && r.arrasteFrame.acompanharam === 20))
  r.ok = mecanica && (mil || Object.values(r.metas).every(Boolean))
  return r
})()
