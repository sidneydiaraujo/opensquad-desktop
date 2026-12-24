// estado: casa
// opcoes: escuro
// Fatia 53, primeira parte, com mouse e teclado de verdade: organizar (direita e mapa, um Ctrl+Z), Tab, Enter, Esc e
// Ctrl+seta, letras de ferramenta e "?", o "+" da seta, trocar o tipo e a lista copiada que vira esquema.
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
  const digitar = async (texto) => { for (const k of texto) await prova.eventos([{ type: 'keyDown', keyCode: k }, { type: 'char', keyCode: k }, { type: 'keyUp', keyCode: k }]) }
  const setas = async () => (await doc()).conectores
  const novos = async () => (await doc()).blocos.filter((b) => !conhecidos.has(b.id))
  const conhecidos = new Set()
  const lembrar = async () => (await doc()).blocos.forEach((b) => conhecidos.add(b.id))
  const doMenu = async (menu, titulo) => { q(`.barra-selecao [data-menu="${menu}"] .barra-controle`).click(); await ate(() => !!q(`[data-menu="${menu}"] .barra-menu`), 10); await espera(150); const b = todos(`[data-menu="${menu}"] .barra-menu button`).find((x) => x.title.startsWith(titulo)); b.click(); await espera(350) }
  const seta = (id, de, para, extra = {}) => ({ op: 'ligar', conector: { id, de: { tipo: 'bloco', id: de }, para: { tipo: 'bloco', id: para }, cor: 'cinza', estilo: 'curvo', traco: 'cheio', setas: 'fim', origem: usuario, ...extra } })
  const separados = async (ids) => { const cs = (await Promise.all(ids.map(bloco))).map((b) => b.caixa); return cs.every((a, i) => cs.every((b, j) => i >= j || a.x + a.largura <= b.x || b.x + b.largura <= a.x || a.y + a.altura <= b.y || b.y + b.altura <= a.y)) }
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

    // 1. organizar: seis blocos embaralhados, um clique
    await window.lousa.blocos.aplicar([
      ...[['a', 0, 0], ['b', 40, 30], ['c', 90, -20], ['d', 20, 100], ['e', 150, 60], ['g', 200, 110]].map(([id, x, y]) => forma(id, 'arredondado', cx(-300 + x, 560 + y, 160, 70), 'Passo ' + id)),
      seta('ab', 'a', 'b'), seta('ac', 'a', 'c'), seta('bd', 'b', 'd'), seta('ce', 'c', 'e'), seta('cg', 'c', 'g'),
    ])
    const seis = ['a', 'b', 'c', 'd', 'e', 'g']
    await ate(() => !!no('g'))
    await espera(400)
    const antes = JSON.stringify((await Promise.all(seis.map(bloco))).map((b) => b.caixa))
    await escolher('g')
    r.barra = todos('.barra-selecao [data-menu]').map((e) => e.dataset.menu).join(' ')
    r.larguraBarra = Math.round(q('.barra-selecao').getBoundingClientRect().width)
    q('.barra-selecao [data-menu="arrumar"] .barra-controle').click()
    await espera(300)
    await prova.foto('1-menu-organizar')
    todos('.barra-menu-organizar button').find((b) => b.title === 'Fluxo para a direita').click()
    await espera(1100)
    r.organizou = (await separados(seis)) && (await bloco('a')).caixa.x < (await bloco('b')).caixa.x && (await bloco('b')).caixa.x < (await bloco('d')).caixa.x
    await prova.foto('2-direita')
    await doMenu('arrumar', 'Mapa mental')
    await espera(900)
    r.mapa = await separados(seis)
    await prova.foto('3-mapa')
    await tecla('Z', ['control'])
    await tecla('Z', ['control'])
    r.voltou = JSON.stringify((await Promise.all(seis.map(bloco))).map((b) => b.caixa)) === antes
    await doMenu('arrumar', 'Fluxo para a direita')
    await espera(900)

    // 2. teclado: Tab cria o filho, Enter o irmao, Esc no vazio desiste, Ctrl+seta anda
    await lembrar()
    await escolher('d')
    await tecla('Tab')
    await digitar('testes')
    await ate(() => document.activeElement?.tagName === 'TEXTAREA' && document.activeElement.value === 'testes', 20)
    r.letrasNoCampo = document.activeElement?.value === 'testes'
    await tecla('Enter')
    await digitar('site')
    await ate(() => document.activeElement?.value === 'site', 20)
    await tecla('Tab')
    await ate(() => document.activeElement?.tagName === 'TEXTAREA' && document.activeElement.value === '', 20)
    await tecla('Escape')
    await espera(500)
    const nasceram = await novos()
    const deles = await setas()
    const [t1, s1] = ['testes', 'site'].map((x) => nasceram.find((b) => b.texto === x))
    r.teclado = nasceram.length === 2 && deles.some((c) => c.de.id === 'd' && c.para.id === t1?.id) && deles.some((c) => c.de.id === 'd' && c.para.id === s1?.id)
    r.voltouAoPai = no(s1.id).classList.contains('selected')
    await tecla('Up', ['control'])
    r.andou = no(t1.id).classList.contains('selected')
    r.paradoNoLugar = (await bloco(t1.id)).caixa.y === t1.caixa.y
    await prova.foto('4-teclado')

    // 3. letras armam a ferramenta; "?" mostra a lista; no campo, a letra e texto
    await tecla('Escape')
    await clicar(vazio())
    await tecla('n')
    r.letraN = q('[data-ferramenta="sticky"]').classList.contains('ativa')
    await tecla('n')
    await tecla('l')
    r.letraL = q('[data-ferramenta="seta"]').classList.contains('ativa')
    await tecla('Escape')
    await prova.eventos([{ type: 'keyDown', keyCode: '?', modifiers: ['shift'] }, { type: 'keyUp', keyCode: '?', modifiers: ['shift'] }])
    r.atalhos = await ate(() => !!q('.janela-esquema.atalhos'), 10)
    await prova.foto('5-atalhos')
    await tecla('Escape')
    r.fechouAtalhos = !q('.janela-esquema')

    // 4. o "+" da seta encaixa um bloco entre os dois
    await lembrar()
    const antesSetas = (await setas()).length
    const p = q('.react-flow__edge[data-id="ab"] path.react-flow__edge-path')
    const m = p.getPointAtLength(p.getTotalLength() * 0.4)
    const tela = new DOMPoint(m.x, m.y).matrixTransform(p.getScreenCTM())
    await mouse('mouseMove', { x: Math.round(tela.x), y: Math.round(tela.y) })
    r.maisAparece = await ate(() => !!q('.mais-na-seta'), 10)
    await prova.foto('6-mais')
    await clicar(centro(q('.mais-na-seta')))
    await digitar('meio')
    await ate(() => document.activeElement?.value === 'meio', 20)
    await tecla('Escape')
    await espera(600)
    const [meio] = await novos()
    const s2 = await setas()
    r.encaixou = meio?.texto === 'meio' && s2.length === antesSetas + 1 && s2.some((c) => c.de.id === 'a' && c.para.id === meio.id) && s2.some((c) => c.de.id === meio.id && c.para.id === 'b')
    await prova.foto('7-encaixado')

    // 5. trocar o tipo: o sticky fica com o texto, as setas e o id
    await escolher('a', 'c')
    await doMenu('forma', 'Sticky')
    r.virou = (await bloco('a')).tipo === 'sticky' && (await bloco('c')).tipo === 'sticky' && (await bloco('a')).texto === 'Passo a' && (await setas()).length === s2.length
    await doMenu('forma', 'Losango')
    r.virouForma = (await bloco('a')).forma === 'losango'
    await tecla('Z', ['control'])
    await tecla('Z', ['control'])
    r.desvirou = (await bloco('a')).tipo === 'forma' && (await bloco('a')).forma === 'arredondado'

    // 6. lista copiada fora vira esquema com Ctrl+V
    await tecla('Escape')
    await clicar(vazio())
    await lembrar()
    const eram = (await setas()).length
    await window.lousa.app.copiar('Lançamento\n  Produto\n    Testes\n  Divulgação\n    Vídeo')
    await tecla('V', ['control'])
    r.perguntou = await ate(() => !!q('.lista-jeitos'), 15)
    await prova.foto('8-lista')
    todos('.lista-jeitos button').find((b) => b.textContent.startsWith('Esquema')).click()
    await ate(async () => (await novos()).length === 5, 20)
    await espera(700)
    r.lista = (await novos()).length === 5 && (await setas()).length === eram + 4 && (await separados((await novos()).map((b) => b.id)))
    await prova.foto('9-esquema')
    await tecla('Z', ['control'])
    r.umCtrlZ = (await novos()).length === 0
    r.semErro = !q('.lousa-erro')
    r.ok = ['organizou', 'mapa', 'voltou', 'letrasNoCampo', 'teclado', 'voltouAoPai', 'andou', 'paradoNoLugar', 'letraN', 'letraL', 'atalhos', 'fechouAtalhos', 'maisAparece', 'encaixou', 'virou', 'virouForma', 'desvirou', 'perguntou', 'lista', 'umCtrlZ', 'semErro'].every((c) => r[c] === true)
  } catch (erro) {
    r.quebrou = String(erro?.stack ?? erro).slice(0, 600)
    r.ok = false
    await prova.foto('9-quebrou')
  }
  return r
})()
