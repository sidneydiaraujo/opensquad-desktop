// estado: casa
// opcoes: escuro
// Fatia 49: setas livres. Mouse de verdade, em 100%, 50% e 150% de zoom:
// 1. puxar a ponta da seta de um bloco para outro religa (cor e rotulo ficam); Ctrl+Z volta; Esc no meio nao muda nada;
// 2. soltar perto da borda prende naquele lado; soltar no vazio deixa a ponta solta;
// 3. puxar o meio curva; mover um bloco, a dobra acompanha; "Endireitar" no menu tira a curva;
// 4. ferramenta Seta: no vazio nasce solta e ja escolhida; a linha inteira arrasta; de bloco a bloco, gruda;
// 5. o destino acende; soltar no mesmo bloco so avisa.
// Fotos: 1-escolhida, 2-destino-aceso, 3-dobrada, 4-estilos, 5-afastado, 6-perto.
;(async () => {
  const { espera } = prova
  const r = {}
  const q = (s) => document.querySelector(s)
  const ate = async (f, vezes = 40) => {
    for (let i = 0; i < vezes; i++) {
      if (await f()) return true
      await espera(150)
    }
    return false
  }
  const doc = async () => (await window.lousa.blocos.listar()).doc
  const seta = async (id) => (await doc()).conectores.find((c) => c.id === id)
  const usuario = { de: 'usuario' }
  const caixa = (x, y, largura = 160, altura = 110) => ({ x, y, largura, altura })
  const sticky = (id, cor, x, y) => ({ op: 'criar', bloco: { id, tipo: 'sticky', texto: id, cor, z: 1, rev: 0, origem: usuario, caixa: caixa(x, y) } })
  const forma = (id, tipo, x, y) => ({ op: 'criar', bloco: { id, tipo: 'forma', forma: tipo, borda: 'azul', texto: id, cor: 'azul', z: 1, rev: 0, origem: usuario, caixa: caixa(x, y) } })
  const liga = (id, a, b, extra = {}) => ({
    op: 'ligar',
    conector: { id, de: { tipo: 'bloco', id: a }, para: { tipo: 'bloco', id: b }, cor: 'verde', estilo: 'curvo', traco: 'cheio', setas: 'fim', origem: usuario, ...extra },
  })
  const vista = () => {
    const [, tx, ty, k] = q('.react-flow__viewport').style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/).map(Number)
    const b = q('.react-flow').getBoundingClientRect()
    return { x: b.left + tx, y: b.top + ty, k }
  }
  const naTela = (x, y) => { const v = vista(); return { x: Math.round(v.x + x * v.k), y: Math.round(v.y + y * v.k) } }
  const centro = (el) => { const c = el.getBoundingClientRect(); return { x: Math.round(c.left + c.width / 2), y: Math.round(c.top + c.height / 2) } }
  const alca = (nome) => q(`.alca-seta[data-alca-seta="${nome}"]`)
  const mouse = (type, p, extra = {}) => prova.eventos([{ type, x: p.x, y: p.y, ...extra }])
  const botao = { button: 'left', clickCount: 1 }
  const clicar = async (p) => { await mouse('mouseMove', p); await mouse('mouseDown', p, botao); await mouse('mouseUp', p, botao); await espera(250) }
  const puxar = async (de, para, { antesDeSoltar, soltar = true } = {}) => {
    await mouse('mouseMove', de)
    await mouse('mouseDown', de, botao)
    for (let i = 1; i <= 6; i++) {
      await mouse('mouseMove', { x: Math.round(de.x + ((para.x - de.x) * i) / 6), y: Math.round(de.y + ((para.y - de.y) * i) / 6) }, { button: 'left' })
      await espera(40)
    }
    // janela escondida: os mouseMove so chegam a cada quadro desenhado, um por segundo
    await espera(antesDeSoltar ? 1300 : 450)
    const visto = antesDeSoltar ? await antesDeSoltar() : null
    if (soltar) await mouse('mouseUp', para, botao)
    await espera(900)
    return visto
  }
  const tecla = async (keyCode, modifiers = []) => { await prova.eventos([{ type: 'keyDown', keyCode, modifiers }, { type: 'keyUp', keyCode, modifiers }]); await espera(350) }
  const noMeioDaLinha = (id) => {
    const c = q(`.react-flow__edge[data-id="${id}"] path.react-flow__edge-path`)
    const m = c.getPointAtLength(c.getTotalLength() * 0.3).matrixTransform(c.getScreenCTM())
    return { x: Math.round(m.x), y: Math.round(m.y) }
  }
  const escolher = async (id) => {
    await clicar(noMeioDaLinha(id))
    r.menuAbriu = (r.menuAbriu ?? true) && (await ate(() => !!q('.menu-conector'), 10))
    await tecla('Escape')
    return ate(() => !!alca('para'), 10)
  }
  const zoomPara = async (alvo) => {
    for (let i = 0; i < 20 && Math.abs(vista().k - alvo) > 0.04; i++) {
      const meio = naTela(190, 690)
      q('.react-flow__pane').dispatchEvent(new WheelEvent('wheel', { deltaY: vista().k > alvo ? 60 : -60, clientX: meio.x, clientY: meio.y, ctrlKey: true, bubbles: true, cancelable: true }))
      await espera(80)
      const falta = Math.abs(vista().k - alvo)
      if (falta < 0.12) break
    }
    await espera(400)
    return vista().k
  }

  try {
  await ate(() => !!q('[data-quadro="t1"]'))
  await espera(500)
  if (prova.dados.opcoes.includes('escuro')) {
    const botao = (texto) => [...document.querySelectorAll('button, [role="radio"]')].find((b) => b.textContent.trim() === texto)
    q('[aria-label="Contas e configurações"]').click()
    await ate(() => !!botao('Aparência'))
    botao('Aparência').click()
    await ate(() => !!botao('Escuro'))
    botao('Escuro').click()
    await espera(400)
    await tecla('Escape')
    r.tema = document.documentElement.dataset.tema
    if (r.tema !== 'escuro') throw new Error('o tema escuro nao entrou')
  }
  // embaixo dos terminais das provas, longe do minimapa
  const X = -60
  const pedido = await window.lousa.blocos.aplicar([
    sticky('a', 'amarelo', X, 560), sticky('b', 'rosa', X + 330, 560), forma('c', 'losango', X + 330, 760),
    liga('s1', 'a', 'b', { rotulo: 'aprova' }),
  ])
  r.recusadas = pedido.recusadas
  await ate(() => !!q('.react-flow__edge[data-id="s1"]'))
  await espera(500)

  // 1. religar
  r.alcas = await escolher('s1')
  await prova.foto('1-escolhida')
  r.acendeu = await puxar(centro(alca('para')), naTela(X + 410, 815), {
    antesDeSoltar: async () => { await prova.foto('2-destino-aceso'); return !!q('.react-flow__node[data-id="c"].alvo-da-seta') },
  })
  let s = await seta('s1')
  r.religou = s.para.id === 'c' && s.para.lado === undefined && s.cor === 'verde' && s.rotulo === 'aprova'
  r.apagouBrilho = !q('.alvo-da-seta')
  await tecla('Z', ['control'])
  r.desfez = (await seta('s1')).para.id === 'b'
  // Esc no meio do arraste
  if (!alca('para')) await escolher('s1')
  const para = centro(alca('para'))
  await puxar(para, naTela(X + 200, 800), { soltar: false })
  await tecla('Escape')
  await mouse('mouseUp', naTela(X + 200, 800), botao)
  await espera(300)
  s = await seta('s1')
  r.escDesistiu = s.para.id === 'b' && s.para.tipo === 'bloco'

  // 2. prender num lado; soltar no vazio; mesmo bloco so avisa
  if (!alca('para')) await escolher('s1')
  await puxar(centro(alca('para')), naTela(X + 330 + 40, 567))
  s = await seta('s1')
  r.prendeu = s.para.lado === 'cima' && s.para.em > 0.15 && s.para.em < 0.35
  await puxar(centro(alca('para')), naTela(X + 40, 615))
  r.mesmoBloco = (await seta('s1')).para.id === 'b' && /mesmo bloco/.test(q('.lousa-aviso')?.textContent ?? '')
  await puxar(centro(alca('para')), naTela(X + 250, 780))
  s = await seta('s1')
  r.soltou = s.para.tipo === 'livre' && Math.abs(s.para.x - (X + 250)) < 4 && Math.abs(s.para.y - 780) < 4
  r.linhaSolta = !!q('.react-flow__edge[data-id="s1"] path.react-flow__edge-path')
  await tecla('Z', ['control'])
  await tecla('Z', ['control'])

  // 3. curvar pelo meio, acompanhar, endireitar
  if (!alca('meio')) await escolher('s1')
  await puxar(centro(alca('meio')), naTela(X + 245, 520))
  s = await seta('s1')
  r.curvou = !!s.dobra && s.dobra.fora < -60
  await prova.foto('3-dobrada')
  const antes = s.dobra
  await window.lousa.blocos.aplicar([{ op: 'mover', caixas: [{ id: 'b', caixa: caixa(X + 330, 520) }] }])
  await espera(400)
  r.dobraFicou = JSON.stringify((await seta('s1')).dobra) === JSON.stringify(antes) && !!alca('meio')
  await clicar(noMeioDaLinha('s1'))
  await ate(() => !!q('.menu-conector'), 10)
  await clicar(centro([...document.querySelectorAll('.menu-conector .conta-menu-item')].find((b) => b.textContent.includes('Endireitar'))))
  await tecla('Escape')
  r.endireitou = !(await seta('s1')).dobra

  // 4. ferramenta Seta
  const ids = async () => new Set((await doc()).conectores.map((c) => c.id))
  const nova = async (velhos) => (await doc()).conectores.find((c) => !velhos.has(c.id))
  const armar = async () => { q('[data-ferramenta="seta"]').click(); return ate(() => !!q('[data-desenhando="seta"]'), 10) }
  let velhos = await ids()
  r.armou = await armar()
  await puxar(naTela(X + 20, 720), naTela(X + 200, 780))
  const livre = await nova(velhos)
  r.nasceuSolta = livre?.de.tipo === 'livre' && livre?.para.tipo === 'livre'
  r.jaEscolhida = await ate(() => !!alca('para'), 10)
  await puxar(naTela(X + 80, 740), naTela(X + 80, 800))
  const andou = await seta(livre.id)
  r.arrastouInteira = Math.abs(andou.de.y - livre.de.y - 60) < 6 && Math.abs(andou.para.y - livre.para.y - 60) < 6 && Math.abs(andou.de.x - livre.de.x) < 3
  velhos = await ids()
  await armar()
  await puxar(naTela(X + 80, 620), naTela(X + 410, 815))
  const grudada = await nova(velhos)
  r.grudou = grudada?.de.id === 'a' && grudada?.para.id === 'c'

  // estilos dobrados, grossura e contorno das formas, para a foto
  await window.lousa.blocos.aplicar([
    forma('d', 'elipse', X + 560, 520), forma('e', 'hexagono', X + 560, 760),
    liga('k1', 'b', 'e', { estilo: 'cotovelo', dobra: { ao: 0.5, fora: 0 }, espessura: 'grossa', cor: 'rosa' }),
    liga('k2', 'd', 'e', { estilo: 'reto', dobra: { ao: 0.5, fora: -90 }, espessura: 'fina', cor: 'roxo' }),
    liga('k3', 'c', 'd', { traco: 'tracejado', cor: 'azul' }),
  ])
  await espera(700)
  await prova.foto('4-estilos')

  // 5. o mesmo gesto com a lousa afastada e aproximada
  const religarNoZoom = async (alvo, foto) => {
    const k = await zoomPara(alvo)
    await tecla('Escape')
    const pegou = await escolher(grudada.id)
    if (!pegou) return { k, pegou }
    const lado = alca('para').getBoundingClientRect().width
    const destino = (await seta(grudada.id)).para.id === 'c' ? ['b', X + 410, 575] : ['c', X + 410, 815]
    await prova.foto(foto)
    await puxar(centro(alca('para')), naTela(destino[1], destino[2]))
    return { k, pegou, lado: Math.round(lado), ok: (await seta(grudada.id)).para.id === destino[0] }
  }
  r.afastado = await religarNoZoom(0.5, '5-afastado')
  r.perto = await religarNoZoom(1.5, '6-perto')
  r.semErro = !q('.lousa-erro')
  r.ok = r.recusadas.length === 0 && ['alcas', 'menuAbriu', 'acendeu', 'religou', 'apagouBrilho', 'desfez', 'escDesistiu', 'prendeu', 'mesmoBloco', 'soltou', 'linhaSolta', 'curvou', 'dobraFicou', 'endireitou', 'armou', 'nasceuSolta', 'jaEscolhida', 'arrastouInteira', 'grudou', 'semErro'].every((k) => r[k] === true) && [r.afastado, r.perto].every((z) => z.ok && z.lado >= 12 && z.lado <= 16)
  } catch (erro) {
    // o que ja passou aparece no resultado: sem isto, um passo quebrado esconde todos os outros
    r.quebrou = String(erro?.stack ?? erro).slice(0, 400)
    r.ok = false
    await prova.foto('9-quebrou')
  }
  return r
})()
