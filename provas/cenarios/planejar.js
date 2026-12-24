// estado: casa
// opcoes: escuro
// Fatia 52 (melhorias da lousa de planejamento), com mouse de verdade:
// 1. as 16 formas desenhadas, cada uma com texto; 2. A+ aumenta a letra de blocos diferentes juntos, 32 pelo menu, negrito,
// um Ctrl+Z por troca; 3. forma sem fundo; 4. alinhar e distribuir a selecao, um Ctrl+Z volta; 5. arrastar perto do
// alinhamento gruda e mostra a guia, que some ao soltar; 6. linha pontilhada e letra do rotulo pelo menu da seta.
// Fotos: 1-formas, 2-letra, 3-arrumar, 4-guia, 5-seta.
;(async () => {
  const { espera } = prova
  const r = {}
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const ate = async (f, vezes = 40) => {
    for (let i = 0; i < vezes; i++) {
      if (await f()) return true
      await espera(150)
    }
    return false
  }
  const doc = async () => (await window.lousa.blocos.listar()).doc
  const bloco = async (id) => (await doc()).blocos.find((b) => b.id === id)
  const usuario = { de: 'usuario' }
  const cx = (x, y, largura = 130, altura = 90) => ({ x, y, largura, altura })
  const criar = (id, extra, caixa) => ({ op: 'criar', bloco: { id, z: 1, rev: 0, origem: usuario, caixa, ...extra } })
  const forma = (id, tipo, caixa, texto = tipo) => criar(id, { tipo: 'forma', forma: tipo, borda: 'azul', cor: 'azul', texto }, caixa)
  const centro = (el) => { const c = el.getBoundingClientRect(); return { x: Math.round(c.left + c.width / 2), y: Math.round(c.top + c.height / 2) } }
  const botao = { button: 'left', clickCount: 1 }
  const mouse = (type, p, extra = {}) => prova.eventos([{ type, x: p.x, y: p.y, ...extra }])
  const clicar = async (p, modifiers = []) => {
    await prova.eventos([{ type: 'mouseMove', ...p }, { type: 'mouseDown', ...p, ...botao, modifiers }, { type: 'mouseUp', ...p, ...botao, modifiers }])
    await espera(300)
  }
  const tecla = async (keyCode, modifiers = []) => { await prova.eventos([{ type: 'keyDown', keyCode, modifiers }, { type: 'keyUp', keyCode, modifiers }]); await espera(350) }
  const no = (id) => q(`.react-flow__node[data-id="${id}"]`)
  const daBarra = (titulo) => q(`.barra-selecao [title^="${titulo}"]`)
  const letraNaTela = (id) => Math.round(parseFloat(getComputedStyle(no(id).querySelector('.bloco-texto')).fontSize))
  // escolhe varios: clique no primeiro, Ctrl+clique nos outros
  const escolher = async (...ids) => {
    await tecla('Escape')
    await clicar(vazio())
    await clicar(centro(no(ids[0])))
    await prova.eventos([{ type: 'keyDown', keyCode: 'Control', modifiers: ['control'] }])
    for (const id of ids.slice(1)) await clicar(centro(no(id)), ['control'])
    await prova.eventos([{ type: 'keyUp', keyCode: 'Control' }])
    return ate(() => !!q('.barra-selecao'), 10)
  }
  const vazio = () => { const f = q('.react-flow').getBoundingClientRect(); return { x: Math.round(f.left + 260), y: Math.round(f.top + 90) } }
  try {
    await ate(() => !!q('[data-quadro="t1"]'))
    await espera(500)
    if (prova.dados.opcoes.includes('escuro')) {
      const b = (texto) => todos('button, [role="radio"]').find((x) => x.textContent.trim() === texto)
      q('[aria-label="Contas e configurações"]').click()
      await ate(() => !!b('Aparência'))
      b('Aparência').click()
      await ate(() => !!b('Escuro'))
      b('Escuro').click()
      await espera(400)
      await tecla('Escape')
    }

    // 1. as formas, embaixo dos terminais
    const FORMAS = ['retangulo', 'arredondado', 'elipse', 'losango', 'cilindro', 'hexagono', 'paralelogramo', 'trapezio', 'triangulo', 'pentagono', 'estrela', 'cruz', 'seta', 'documento', 'balao', 'nuvem']
    const pedido = await window.lousa.blocos.aplicar(FORMAS.map((f, i) => forma('f_' + f, f, cx(-330 + (i % 8) * 150, 540 + Math.floor(i / 8) * 120))))
    r.recusadas = pedido.recusadas.length
    r.formas = await ate(() => FORMAS.every((f) => (no('f_' + f)?.querySelector('path')?.getAttribute('d') ?? '').length > 10))
    await espera(500)
    await prova.foto('1-formas')
    await window.lousa.blocos.aplicar([{ op: 'remover', ids: FORMAS.map((f) => 'f_' + f) }])

    // 2. letra
    await window.lousa.blocos.aplicar([
      criar('s', { tipo: 'sticky', cor: 'amarelo', texto: 'Ideia' }, cx(-200, 560, 180, 130)),
      forma('e', 'nuvem', cx(60, 600, 200, 130), 'Nuvem'),
      criar('t', { tipo: 'texto', tamanho: 'titulo', texto: 'Plano' }, cx(330, 580, 180, 70)),
      forma('d', 'documento', cx(560, 640, 160, 110), 'Doc'),
    ])
    await ate(() => !!no('d'))
    await espera(400)
    r.barra = await escolher('s', 'e')
    daBarra('Aumentar a letra').click()
    r.maisUm = (await ate(() => letraNaTela('s') === 16 && letraNaTela('e') === 16, 15))
    daBarra('Tamanho da letra').click()
    await ate(() => !!q('.barra-menu-letras'), 10)
    todos('.barra-menu-letras button').find((b) => b.textContent === '32').click()
    r.trinta = await ate(() => letraNaTela('s') === 32 && letraNaTela('e') === 32, 15)
    daBarra('Negrito').click()
    r.negrito = await ate(async () => (await bloco('s')).negrito === true && (await bloco('e')).negrito === true, 15)
    await espera(300)
    await prova.foto('2-letra')
    // 3. sem fundo
    await escolher('e')
    daBarra('Sem fundo').click()
    r.semFundo = await ate(() => no('e').querySelector('path').getAttribute('fill') === 'none', 15)
    await tecla('Z', ['control'])
    await tecla('Z', ['control'])
    await tecla('Z', ['control'])
    r.desfezUmPorVez = !(await bloco('e')).vazada && !(await bloco('s')).negrito && letraNaTela('s') === 16

    // 4. alinhar e distribuir
    const y = async () => Promise.all(['s', 'e', 't', 'd'].map(async (id) => (await bloco(id)).caixa.y))
    const antes = await y()
    await escolher('s', 'e', 't', 'd')
    daBarra('Organizar e alinhar').click()
    await ate(() => !!q('.barra-menu-organizar'), 10)
    await espera(200)
    await prova.foto('3-arrumar')
    todos('.barra-menu-organizar button').find((b) => b.title === 'Alinhar em cima').click()
    r.alinhou = await ate(async () => (await y()).every((v) => v === 560), 15)
    daBarra('Organizar e alinhar').click()
    await ate(() => !!q('.barra-menu-organizar'), 10)
    todos('.barra-menu-organizar button').find((b) => b.title.startsWith('Mesmo espaço entre eles, na horizontal')).click()
    await espera(500)
    const cs = (await Promise.all(['s', 'e', 't', 'd'].map(bloco))).map((b) => b.caixa)
    const vaos = [1, 2, 3].map((i) => cs[i].x - cs[i - 1].x - cs[i - 1].largura)
    r.vaos = vaos
    r.distribuiu = Math.max(...vaos) - Math.min(...vaos) <= 1
    await tecla('Z', ['control'])
    await tecla('Z', ['control'])
    r.desfezArrumar = JSON.stringify(await y()) === JSON.stringify(antes)

    // 5. guia: o "d" sobe ate perto da nuvem
    await tecla('Escape')
    await clicar(vazio())
    const k = Number(/scale\(([\d.]+)\)/.exec(q('.react-flow__viewport').style.transform)[1])
    const de = centro(no('d'))
    const para = { x: de.x + 6, y: de.y - Math.round(37 * k) }
    await mouse('mouseMove', de)
    await mouse('mouseDown', de, botao)
    for (let i = 1; i <= 6; i++) {
      await mouse('mouseMove', { x: Math.round(de.x + ((para.x - de.x) * i) / 6), y: Math.round(de.y + ((para.y - de.y) * i) / 6) }, { button: 'left' })
      await espera(60)
    }
    await espera(1300)
    r.guias = todos('.guia-alinhar').length
    await prova.foto('4-guia')
    await mouse('mouseUp', para, botao)
    await espera(900)
    r.yFinal = (await bloco('d')).caixa.y
    // alinhou de verdade: comeco, meio ou fim dele igual ao de outro bloco
    const eixo = (c) => [c.y, c.y + c.altura / 2, c.y + c.altura]
    const dele = eixo((await bloco('d')).caixa)
    const deles = (await Promise.all(['s', 'e', 't'].map(bloco))).flatMap((b) => eixo(b.caixa))
    r.grudou = r.guias > 0 && r.yFinal !== 640 && dele.some((v) => deles.includes(v))
    r.guiaSumiu = todos('.guia-alinhar').length === 0

    // 6. seta pontilhada com rotulo grande
    await window.lousa.blocos.aplicar([{ op: 'ligar', conector: { id: 'k', de: { tipo: 'bloco', id: 's' }, para: { tipo: 'bloco', id: 'e' }, rotulo: 'vira', cor: 'rosa', estilo: 'reto', traco: 'cheio', setas: 'fim', origem: usuario } }])
    await ate(() => !!q('[data-conector="k"]'))
    await espera(400)
    await clicar(centro(q('[data-conector="k"]')))
    await ate(() => !!q('.menu-conector'), 10)
    const doMenu = async (nome) => { todos('.menu-conector button').find((b) => b.title === nome).click(); await espera(300) }
    await doMenu('Pontilhado')
    await doMenu('Letra grande')
    const k1 = (await doc()).conectores.find((c) => c.id === 'k')
    r.seta = k1.traco === 'pontilhado' && k1.letra === 'g' && getComputedStyle(q('[data-conector="k"]')).fontSize === '24px'
    await prova.foto('5-seta')
    r.semErro = !q('.lousa-erro')
    r.ok = r.recusadas === 0 && ['formas', 'barra', 'maisUm', 'trinta', 'negrito', 'semFundo', 'desfezUmPorVez', 'alinhou', 'distribuiu', 'desfezArrumar', 'grudou', 'guiaSumiu', 'seta', 'semErro'].every((c) => r[c] === true)
  } catch (erro) {
    r.quebrou = String(erro?.stack ?? erro).slice(0, 400)
    r.ok = false
    await prova.foto('9-quebrou')
  }
  return r
})()
