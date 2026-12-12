/* Motor de posição: dado o modo e os cards, calcula onde cada estação, trilho e ticket fica e escreve em variáveis
   CSS (--x, --y, --w...). A animação é toda de CSS (transition), então mudar de etapa é só mudar o número. */
(function (M) {
  const E = M.ETAPAS
  const REGUA = 60 // altura da régua de estações
  const TK_W = 284 // largura do ticket (normal)
  const TK_H = 38 // altura do ticket (normal)
  const LINHA = 52 // altura de uma linha de trilho (ticket + haste + trilho + respiro)
  const CARD_MAX = 104 // altura do ticket na coluna (maximizado): faixa do canhoto + corpo
  const MOSTRA_FEITOS = 2 // quantos concluídos ficam na coluna Concluído do maximizado
  const px = (n) => Math.round(n * 100) / 100 + 'px'
  const reduz = window.matchMedia('(prefers-reduced-motion: reduce)')

  M.largura = () => M.LARG[M.est.modo][M.est.varios ? 1 : 0]
  M.agDe = (c) => (M.est.varios ? c.ag : 0)
  M.etapa = (c) => E[c.est]
  /* sem movimento a trocar: parado para foto, sem animação (1º quadro) ou preferência do sistema */
  M.instante = () => M.est.parado || reduz.matches || document.body.classList.contains('sem-anim')

  /* todos os concluídos (os de antes + os cards desta sessão), do mais recente ao mais antigo */
  M.feitos = () =>
    [
      ...M.HIST,
      ...M.cards.filter((c) => c.est === 6 && c.tFim != null)
        .map((c) => ({ num: c.num, ag: c.ag, sk: c.sk, tarefa: c.tarefa, dur: c.dur, tFim: c.tFim })),
    ].sort((a, b) => b.tFim - a.tFim)

  /* alturas extras sob o ticket: o pedido de permissão e o motivo do bloqueio */
  const extra = (c, max) => (c.alerta ? (max ? 74 : 32) : c.bloq ? (max ? 40 : 22) : 0)

  /* ordem dos trilhos: por terminal (quando são vários) e depois pela ordem de nascimento */
  M.ordem = (lista) =>
    [...lista].sort((a, b) => (M.est.varios ? M.agDe(a) - M.agDe(b) : 0) || a.n - b.n)

  M.foco = () => {
    const vivos = M.cards.filter((c) => !c.pilha)
    return vivos.sort((a, b) => b.ult - a.ult)[0] || null
  }

  /* O ticket muda de cara só quando CHEGA na etapa nova (vis): enquanto desliza ele fica "levantado" (anda) e, na
     chegada, assenta e o carimbo da etapa bate no canhoto (par alterna 0/1 para reiniciar a animação). A posição e o
     trecho aceso do trilho já vão para a etapa nova na hora (est). */
  M.pinta = (c) => {
    const max = M.est.modo === 'max'
    if (c.vis == null) c.vis = c.est
    if (c.vis !== c.est) {
      if (M.instante()) { clearTimeout(c.timer); c.timer = 0; c.anda = false; c.vis = c.est }
      else if (!c.timer) {
        c.anda = true
        c.timer = setTimeout(() => { c.timer = 0; c.anda = false; c.vis = c.est; c.par = c.par === 0 ? 1 : 0; M.pinta(c); M.tempos() }, 900)
      }
    }
    const e = E[c.vis], trab = c.vis >= 1 && c.vis <= 3 && !c.alerta
    c.el.className = `tk s-${e.k}${c.alerta ? ' s-alerta' : ''}${c.pilha && !max ? ' s-pilha' : ''}${c.arq ? ' s-arq' : ''}` +
      `${trab ? ' trab' : ''}${c.anda ? ' anda' : ''}${c.par == null ? '' : ' p' + c.par}`
    for (const el of [c.el, c.tr, c.dot]) {
      el.style.setProperty('--ec', `var(${E[c.est].cor})`)
      el.style.setProperty('--ag', `var(${M.AGENTES[M.agDe(c)].cor})`)
    }
    c.el.style.setProperty('--ev', `var(${c.alerta ? '--esp' : e.cor})`)
    c.lab.textContent = c.alerta ? 'PEDE' : e.ab
    c.nm.textContent = '#' + c.num
    c.tr.className = 'trilho' + (c.est === 4 ? ' bloq' : '') + (c.pilha && !max ? ' fora' : '')
  }

  M.layout = function () {
    const e = M.est, d = M.dom, W = M.largura(), max = e.modo === 'max'
    d.et.style.setProperty('--W', W + 'px')
    d.et.dataset.modo = e.modo
    d.et.classList.toggle('varios-on', e.varios)
    d.mapa.toggleAttribute('data-max', max)

    /* concluídos no maximizado: só os mais recentes ficam na coluna; o resto vai para o histórico (botão "Ver os N") */
    const feitosCards = M.cards.filter((c) => c.est === 6).sort((a, b) => b.tFim - a.tFim)
    const mostrados = new Set(feitosCards.slice(0, MOSTRA_FEITOS))
    const total = M.feitos().length
    M.cards.forEach((c) => { c.arq = max && c.est === 6 && !mostrados.has(c); c.el.classList.toggle('s-arq', c.arq) })

    /* geometria das estações: no normal o ticket fica centrado na estação; no máximo viram colunas */
    let xs, w, h, cw
    if (max) { cw = (W - 32) / 7; xs = (i) => 16 + cw * (i + 0.5); w = cw - 14; h = CARD_MAX }
    else {
      const x0 = 16 + TK_W / 2, passo = (W - 32 - TK_W) / 6
      xs = (i) => x0 + passo * i; w = TK_W; h = TK_H; cw = passo
    }

    const todos = M.ordem(M.cards.filter((c) => max || !c.pilha))
    const visiveis = todos.filter((c) => !c.arq)
    const nota = (c, x, y) => {
      const s = c.el.style, ew = max ? w : 420
      const esq = max ? 0 : Math.min(Math.max(x - ew / 2, 8), W - ew - 8) - (x - w / 2)
      s.setProperty('--x', px(x)); s.setProperty('--y', px(y)); s.setProperty('--w', px(w)); s.setProperty('--h', px(h))
      s.setProperty('--exw', px(ew)); s.setProperty('--exx', px(esq))
    }
    let mh
    if (max) {
      const col = E.map(() => 0)
      visiveis.forEach((c) => {
        nota(c, xs(c.est), REGUA + 12 + col[c.est])
        col[c.est] += CARD_MAX + 8 + extra(c, true)
      })
      todos.filter((c) => c.arq).forEach((c) => nota(c, xs(6), REGUA + 12))
      const temMais = total > MOSTRA_FEITOS
      d.mais.style.setProperty('--x', px(16 + cw * 6 + 4)); d.mais.style.setProperty('--y', px(REGUA + 12 + col[6]))
      d.mais.style.setProperty('--w', px(cw - 8))
      d.mais.classList.toggle('on', temMais)
      d.mais.textContent = 'Ver os ' + total + ' concluídos'
      if (temMais) col[6] += 36
      mh = Math.max(REGUA + 12 + Math.max(...col) + 6, 410)
      d.cols.forEach((el, i) => {
        el.style.setProperty('--x', px(16 + cw * i + 4)); el.style.setProperty('--cw', px(cw - 8))
        el.classList.toggle('vazia', !visiveis.some((c) => c.est === i))
      })
    } else {
      d.mais.classList.remove('on')
      let y = REGUA + 4, ant = null
      visiveis.forEach((c) => {
        if (e.varios && ant !== null && M.agDe(c) !== ant) y += 4 // respiro entre terminais
        ant = M.agDe(c)
        nota(c, xs(c.est), y)
        c.tr.style.setProperty('--ty', px(y + TK_H + 6))
        c.tr.style.setProperty('--tw', px(xs(c.est) - 16))
        y += LINHA + extra(c, false)
      })
      mh = Math.max(y + 4, 130)
      d.cols.forEach((el) => { el.style.setProperty('--x', px(xs(3))); el.style.setProperty('--cw', '0px') })
    }
    M.cards.filter((c) => c.pilha && !max).forEach((c) => nota(c, W - 40, 22))
    d.corpo.style.setProperty('--mh', px(mh))

    /* régua: estações, linha mestra e o trecho aceso até o card em foco */
    const foco = M.foco()
    const fe = foco ? foco.est : 0
    d.linha.style.left = px(xs(0)); d.linha.style.width = px(xs(6) - xs(0))
    d.linha.style.setProperty('--ecf', `var(${E[fe].cor})`)
    d.linha.style.setProperty('--lit', px(xs(fe) - xs(0)))
    d.est.forEach((el, i) => {
      const st = M.cards.filter((c) => c.est === i && (!c.pilha || max))
      const ocupada = st.length > 0
      el.style.setProperty('--x', px(xs(i))); el.style.setProperty('--ew', px(max ? cw - 10 : 100))
      el.style.setProperty('--ce', `var(${E[i].cor})`)
      el.className = 'est' + (i <= fe && foco ? ' passou' : '') + (ocupada ? ' ocupada' : '') + (i === fe ? ' foco' : '') +
        (i === 6 ? ' fim' : '') + (st.some((c) => c.alerta) ? ' alerta' : '') + (st.some((c) => c.bloq) ? ' bloq' : '')
      el.querySelector('.nm').textContent = max ? E[i].longo : E[i].nome
      el.querySelector('.n').textContent = max && i === 6 ? total : st.length
    })
    d.guias.forEach((el, i) => el.style.setProperty('--x', px(xs(i))))
    d.pilha.style.setProperty('--px', px(W - 40))
  }

  /* conectores: do botão do kanban de cada terminal até a base da etiqueta, em cotovelo com cantos redondos */
  M.conectar = function () {
    const svg = M.dom.svg, et = M.dom.et.getBoundingClientRect()
    const botoes = [...document.querySelectorAll('.quadro .kb')]
    const aviso = M.cards.some((c) => c.alerta)
    svg.classList.toggle('some', M.dom.et.classList.contains('fechada'))
    const sig = [et.left, et.right, et.bottom, aviso, botoes.length, ...botoes.map((b) => b.getBoundingClientRect().left)].join('|')
    if (sig === M.sigCx) return
    M.sigCx = sig
    let h = ''
    botoes.forEach((b) => {
      const r = b.getBoundingClientRect()
      const bx = r.left + r.width / 2, by = r.top + 2, ly = et.bottom - 1
      const lx = Math.min(Math.max(bx, et.left + 40), et.right - 40)
      const meio = ly + 9, k = 7, s = Math.sign(lx - bx) /* cotovelo logo abaixo da etiqueta, longe das abas */
      const d = Math.abs(lx - bx) < 2
        ? `M${bx} ${by}V${ly}`
        : `M${bx} ${by}V${meio + k}Q${bx} ${meio} ${bx + s * k} ${meio}H${lx - s * k}Q${lx} ${meio} ${lx} ${meio - k}V${ly}`
      h += `<path class="${aviso ? 'aviso' : ''}" d="${d}"/><circle cx="${bx}" cy="${by}" r="4"/><circle cx="${lx}" cy="${ly}" r="4"/>`
    })
    svg.innerHTML = h
  }
})(window.MZ)
