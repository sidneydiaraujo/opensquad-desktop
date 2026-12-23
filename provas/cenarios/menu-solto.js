// estado: codex
// opcoes: sem-claude
// Menus do cabecalho do quadro (modelo, esforco, conta, "+"), rodar com `sem-claude`: abrem junto do botao e cabem na
// janela; fecham quando a lousa e arrastada, quando a roda move a lousa e quando o quadro e arrastado. Antes o React
// Flow engolia o clique e o menu ficava solto, por cima de outros quadros (print do Sidney em 20/12/2026).
// Fotos: 1-aberto, 2-depois-de-arrastar, 3-embaixo.
;(async () => {
  const { espera } = prova
  const r = { erros: [] }
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const ate = async (f, vezes = 40) => {
    for (let i = 0; i < vezes && !f(); i++) await espera(150)
    return !!f()
  }
  const botoes = { modelo: () => todos('.chip-modelo .quadro-modelo')[0], conta: () => q('.quadro-conta') }
  const abrir = async (nome) => {
    botoes[nome]().click()
    await ate(() => !!q('.conta-menu'), 10)
    await espera(150)
  }
  const arrastar = async (de, dx, dy) => {
    await prova.eventos([{ type: 'mouseMove', ...de }, { type: 'mouseDown', ...de, button: 'left', clickCount: 1 }])
    for (let i = 1; i <= 5; i++) {
      await prova.eventos([{ type: 'mouseMove', x: Math.round(de.x + (dx * i) / 5), y: Math.round(de.y + (dy * i) / 5), button: 'left', modifiers: ['leftButtonDown'] }])
      await espera(60)
    }
    await prova.eventos([{ type: 'mouseUp', x: de.x + dx, y: de.y + dy, button: 'left', clickCount: 1 }])
    await espera(700)
  }
  // distancia do menu ao botao (0 = encostado)
  const longe = (nome) => {
    const [m, b] = [q('.conta-menu')?.getBoundingClientRect(), botoes[nome]().getBoundingClientRect()]
    if (!m) return null
    const vao = (a1, a2, b1, b2) => Math.max(0, b1 - a2, a1 - b2)
    return Math.round(Math.max(vao(m.left, m.right, b.left, b.right), vao(m.top, m.bottom, b.top, b.bottom)))
  }
  const cabe = () => { const m = q('.conta-menu').getBoundingClientRect(); return m.left >= 0 && m.top >= 0 && m.right <= innerWidth && m.bottom <= innerHeight }
  const vazio = () => {
    for (let y = innerHeight - 60; y > 120; y -= 40) for (let x = innerWidth - 60; x > 500; x -= 40) if (document.elementFromPoint(x, y)?.classList.contains('react-flow__pane')) return { x, y }
    throw new Error('sem lugar vazio na lousa')
  }
  try {
    await ate(() => !!botoes.modelo(), 80)
    await espera(1500)
    for (const nome of ['modelo', 'conta']) {
      const s = (r[nome] = {})
      await abrir(nome)
      s.perto = longe(nome) <= 8 && cabe()
      if (nome === 'modelo') await prova.foto('1-aberto')
      await arrastar(vazio(), -90, -60)
      s.lousa = longe(nome)
      if (nome === 'modelo') await prova.foto('2-depois-de-arrastar')
      if (!q('.conta-menu')) await abrir(nome)
      const v = vazio()
      await prova.eventos([{ type: 'mouseMove', ...v }, { type: 'mouseWheel', ...v, deltaX: 0, deltaY: -120, canScroll: true }])
      await espera(900)
      s.roda = longe(nome)
      if (!q('.conta-menu')) await abrir(nome)
      const t = q('.quadro-titulo, .cabecalho-quadro').getBoundingClientRect()
      await arrastar({ x: Math.round(t.left + t.width / 2), y: Math.round(t.top + t.height / 2) }, 70, 40)
      s.quadro = longe(nome)
      document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
      await espera(200)
      s.foraFecha = !q('.conta-menu')
    }
    // com o botao perto do rodape, o menu sobe em vez de sair da janela
    const b = botoes.modelo().getBoundingClientRect()
    await arrastar(vazio(), 0, 0)
    for (let i = 0; i < 4 && botoes.modelo().getBoundingClientRect().bottom < innerHeight - 90; i++) {
      const alvo = Math.min(300, innerHeight - 60 - botoes.modelo().getBoundingClientRect().bottom)
      const v = vazio()
      await arrastar({ x: v.x, y: 140 }, 0, alvo)
    }
    r.desceu = Math.round(botoes.modelo().getBoundingClientRect().top - b.top)
    await abrir('modelo')
    r.embaixoCabe = cabe() && longe('modelo') <= 8
    await prova.foto('3-embaixo')
  } catch (e) {
    r.erros.push(String(e?.stack ?? e).slice(0, 300))
  }
  // fechado (null) ou encostado no botao
  const bom = (v) => v === null || v <= 8
  r.ok = r.erros.length === 0 && ['modelo', 'conta'].every((n) => r[n].perto && bom(r[n].lousa) && bom(r[n].roda) && bom(r[n].quadro) && r[n].foraFecha) && r.embaixoCabe
  return r
})()
