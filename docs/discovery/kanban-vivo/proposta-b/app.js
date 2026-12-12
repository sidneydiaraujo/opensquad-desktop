/* Simulação e controles. O estado fica em M.cards; cada ação do roteiro muda os números e chama atualiza(),
   que repinta tudo. No app de verdade, quem chamaria atualiza() seria o watcher do KANBAN.md + os ganchos do agente.
   A lista de concluídos (abrir, fechar, desenhar) mora em concluidos.js. */
(function (M) {
  const { ETAPAS: E, SKILLS: SK, AGENTES: A, ic, fmt, fmtLongo } = M
  const $ = (s) => document.querySelector(s)
  const q = new URLSearchParams(location.search)
  M.est = {
    tema: q.get('tema') === 'escuro' ? 'escuro' : 'claro',
    modo: ['min', 'max'].includes(q.get('modo')) ? q.get('modo') : 'normal',
    varios: q.get('varios') === '1', parado: q.get('parado') === '1', pausa: false,
  }
  M.cards = []; M.logs = []
  M.dom = {
    et: $('#etiqueta'), corpo: $('#corpo'), mapa: $('#mapa'), linha: $('#linha'), pilha: $('#pilha'), mais: $('#mais'),
    svg: $('#conectores'), est: [], guias: [], cols: [],
  }
  let rt = 0, pi = 0, seq = 0, evs = [...M.ROTEIRO].sort((a, b) => a[0] - b[0]), n = 0
  const agora = () => rt * M.ESCALA

  /* ---------- cards ---------- */
  function criar(id) {
    const def = M.CARDS[id], sk = SK[def.sk]
    const t0 = def.t0 ?? agora()
    const c = {
      id, ...def, est: def.est || 0, n: n++, ult: ++seq, alerta: null, bloq: null, pilha: !!def.pilha, agora: 'na fila',
      tFim: def.tFim ?? null, t0, dur: def.dur ? [...def.dur] : [0, 0, 0, 0, 0, 0], entrou: def.tFim ?? t0,
    }
    c.el = document.createElement('div')
    /* ticket: canhoto (número + etapa) | corpo (ícone da skill, título, tempo, skill · o que faz); a haste prende ao trilho */
    c.el.innerHTML = `<div class="tkf"><div class="tkc"><div class="can"><b class="num"></b><span class="sino">${ic('alerta')}</span><span class="et"></span></div>` +
      `<div class="cor"><span class="av">${ic(sk.ic)}</span><b class="t1"></b><span class="tm"></span><span class="t2"></span><span class="t3"></span></div></div><span class="haste"></span></div><div class="extra"></div>`
    c.tr = document.createElement('div'); c.tr.innerHTML = '<i class="trecho"></i>'
    c.dot = document.createElement('i')
    $('#cartoes').append(c.el); $('#trilhos').append(c.tr); $('.mini-tr').append(c.dot)
    c.t1 = c.el.querySelector('.t1'); c.t2 = c.el.querySelector('.t2'); c.t3 = c.el.querySelector('.t3')
    c.tm = c.el.querySelector('.tm'); c.ex = c.el.querySelector('.extra'); c.lab = c.el.querySelector('.et'); c.nm = c.el.querySelector('.num')
    M.cards.push(c); byId[id] = c
    return c
  }
  const byId = {}
  function textos(c) {
    const sk = SK[c.sk], ag = A[M.agDe(c)]
    c.t1.textContent = c.tarefa
    c.t2.textContent = `${sk.curto} · ${c.agora}`
    c.t3.textContent = M.est.varios ? `${ag.nome} · ${sk.curto}` : sk.nome
    c.el.title = `#${c.num} ${c.tarefa}\n${sk.nome} · ${ag.nome}\n${c.agora}`
    c.dot.className = 'pt' + (c === M.foco() ? ' foco' : '') + (c.alerta ? ' alerta' : '') + (c.pilha ? ' pilha' : '')
    c.dot.style.setProperty('--e', (c.est / 6) * 100 + '%')
    c.ex.innerHTML = c.alerta
      ? `<span class="ex-txt">${ic('alerta')}<span>Pede permissão · ${c.alerta}</span></span><button class="ex-bt" data-id="${c.id}">Ver no terminal</button>`
      : c.bloq ? `<span class="ex-txt">${ic('stop')}<span>${c.bloq}</span></span>` : ''
  }
  function tempos() {
    for (const c of M.cards) {
      const s = (c.tFim ?? agora()) - c.t0
      c.tm.textContent = c.vis === 6 ? '✓ ' + fmtLongo(s) : fmt(s)
    }
  }
  M.tempos = tempos

  /* ---------- ações do roteiro ---------- */
  const log = (c, cls, txt) => M.logs.push({ ag: c.ag, cls, txt })
  /* mudar de etapa fecha o tempo da etapa em que o card estava (alimenta a lista de concluídos) */
  const entra = (c, e) => { const t = agora(); c.dur[c.est] += Math.max(0, t - c.entrou); c.entrou = t; c.est = e }
  const mover = (c, e, t) => { entra(c, e); c.agora = t; c.alerta = c.bloq = null; c.ult = ++seq }
  const ACOES = {
    nasce: (c) => log(c, 'd', `• novo card: ${c.tarefa}`),
    move: (c, e, t) => { mover(c, e, t); log(c, e === 5 ? 'o' : 'd', `${e === 5 ? '✓' : '•'} ${SK[c.sk].curto}: ${t}`) },
    alerta: (c, t) => { c.alerta = t; c.ult = ++seq; log(c, 'w', `? Permitir: ${t}`); log(c, 'd', '  Sim · Não · Sempre nesta pasta') },
    permite: (c) => { c.alerta = null; c.ult = ++seq; log(c, 'o', '✓ permitido, seguindo') },
    bloqueia: (c, t) => { entra(c, 4); c.bloq = t; c.alerta = null; c.agora = 'aguardando decisão'; c.ult = ++seq; log(c, 'w', `? ${t}`) },
    concluir: (c) => { mover(c, 6, 'concluído'); c.tFim = agora(); log(c, 'o', `✓ ${c.tarefa} em ${fmtLongo(c.tFim - c.t0)}`) },
    pilha: (c) => { c.pilha = true; c.ult = ++seq },
  }
  function disparar([, tipo, id, ...arg]) {
    const c = tipo === 'nasce' ? criar(id) : byId[id]
    ACOES[tipo](c, ...arg)
    if (tipo === 'pilha') setTimeout(() => { M.dom.pilha.classList.add('bate'); setTimeout(() => M.dom.pilha.classList.remove('bate'), 600) }, 850)
  }

  /* ---------- tela ---------- */
  function atualiza() {
    M.cards.forEach((c) => { textos(c); M.pinta(c) })
    M.layout(); tempos(); quadros(); cabecalho()
    if (M.hist.aberta) M.hist.render()
  }
  function cabecalho() {
    const vivos = M.cards.filter((c) => !c.pilha), al = vivos.filter((c) => c.alerta), bl = vivos.filter((c) => c.bloq)
    const feitos = M.cards.filter((c) => c.pilha), andando = vivos.filter((c) => c.est >= 1 && c.est <= 5 && !c.alerta && !c.bloq)
    const chip = $('#et-chip')
    const [cls, ico, txt] = al.length ? ['esp', 'alerta', `${al.length} pede permissão`] : bl.length ? ['perigo', 'stop', `${bl.length} bloqueado`]
      : andando.length ? ['trab', 'gira', `${andando.length} em andamento`] : ['ok', 'check', 'tudo em dia']
    chip.className = 'et-chip ' + cls; chip.innerHTML = ic(ico, cls === 'trab' ? 'gira' : '') + txt
    $('#et-sub').textContent = `lousa-ia · ${M.cards.length - feitos.length} cards · ${M.est.varios ? '3 terminais' : '1 terminal'}`
    /* selo da pilha: só conta quem já pousou nela (3 s depois de concluir); a lista mostra todos os concluídos */
    const naPilha = feitos.length + M.HIST.length, todos = M.feitos().length
    $('#pilha-n').textContent = naPilha
    M.dom.pilha.className = 'pilha n' + Math.min(naPilha, 3)
    M.dom.pilha.title = `Ver os ${todos} concluídos, com o tempo de cada etapa`
    M.dom.pilha.setAttribute('aria-label', `${naPilha} concluídos. Abrir a lista`)
    $('#et-feitos-n').textContent = todos
    $('#et-feitos').setAttribute('aria-label', `${todos} concluídos. Abrir a lista`)
    $('.et-feitos-t').textContent = todos === 1 ? ' concluído' : ' concluídos'
    const f = M.foco()
    $('#mini').style.setProperty('--ecf', `var(${E[f ? f.est : 0].cor})`)
    $('#mini').style.setProperty('--lw', ((f ? f.est : 0) / 6) * 100 + '%')
    $('#b-max').innerHTML = ic(M.est.modo === 'max' ? 'min' : 'max')
    $('#b-min').innerHTML = ic(M.est.modo === 'min' ? 'max' : 'min')
    $('#b-min').setAttribute('aria-label', M.est.modo === 'min' ? 'Restaurar' : 'Minimizar')
    $('#b-max').setAttribute('aria-label', M.est.modo === 'max' ? 'Restaurar' : 'Maximizar')
  }

  /* o terminal falso: faixa de estado e saída espelham o que o kanban mostra */
  function htmlQuadro(i) {
    const a = A[i]
    return `<article class="quadro" data-ag="${i}"><div class="aba"><span class="mono" style="background:var(${a.cor})">${a.inic}</span>${a.conta} <span class="prov">${a.prov}</span></div>
    <div class="obj"><header class="qh"><div class="nome"><b>${a.nome}</b><small>${ic('pasta')}lousa-ia · ${a.papel}</small></div>
      <div class="acoes"><button class="bt-ic kb" aria-label="Kanban ao vivo" aria-expanded="true">${ic('kanban')}<span class="badge"></span></button>
      <button class="bt-ic" aria-label="Ampliar">${ic('max')}</button><button class="bt-ic" aria-label="Fechar">${ic('x')}</button></div></header>
      <div class="faixa"><span class="estado"></span><span class="det"></span></div><div class="term"></div>
      <footer class="envio"><button class="chip">Continue</button><button class="chip">Rode os testes</button><div class="escrever"><span>Escrever para ${a.nome}</span><button class="bt-ic" aria-label="Enviar">${ic('sobe')}</button></div></footer></div></article>`
  }
  function montaQuadros() {
    const qs = $('#quadros'), nq = M.est.varios ? 3 : 1
    qs.className = 'quadros' + (M.est.varios ? ' varios' : '')
    qs.style.setProperty('--wq', (M.est.varios ? 1224 : 860) + 'px')
    qs.innerHTML = Array.from({ length: nq }, (_, i) => htmlQuadro(i)).join('')
  }
  function quadros() {
    const aberta = !M.dom.et.classList.contains('fechada')
    document.querySelectorAll('.quadro').forEach((el, i) => {
      const meus = M.cards.filter((c) => M.agDe(c) === i && !c.pilha)
      const al = meus.find((c) => c.alerta), bl = meus.find((c) => c.bloq), tr = meus.filter((c) => c.est >= 1 && c.est <= 5 && !c.bloq)
      const ult = [...tr].sort((a, b) => b.ult - a.ult)[0]
      const [cls, ico, est, det] = al ? ['s-esp', 'alerta', 'Esperando você', 'permissão: ' + al.alerta]
        : bl ? ['s-esp', 'alerta', 'Esperando você', 'decisão: ' + bl.bloq]
        : tr.length ? ['s-trab', 'gira', 'Trabalhando', ult ? ult.agora : '']
        : M.cards.some((c) => M.agDe(c) === i && c.pilha) && !meus.length ? ['s-ok', 'check', 'Terminou', 'tudo concluído'] : ['s-dorme', 'check', 'Parado', 'nada em andamento']
      const f = el.querySelector('.faixa'); f.className = 'faixa ' + cls
      el.querySelector('.estado').innerHTML = ic(ico, ico === 'gira' ? 'gira' : '') + est
      el.querySelector('.det').textContent = det
      const kb = el.querySelector('.kb'), avisos = meus.filter((c) => c.alerta || c.bloq).length
      kb.setAttribute('aria-expanded', aberta); kb.classList.toggle('tem-aviso', avisos > 0 && (!aberta || M.est.modo === 'min'))
      kb.querySelector('.badge').textContent = avisos
      const linhas = M.logs.filter((l) => !M.est.varios || l.ag === i).slice(-4)
      el.querySelector('.term').innerHTML = `<span class="a">›</span> Siga o KANBAN.md e avise a etiqueta\n` +
        linhas.map((l) => `<span class="${l.cls}">${l.txt}</span>`).join('\n')
    })
  }
  function chamar(id) {
    const el = document.querySelector(`.quadro[data-ag="${M.agDe(byId[id])}"]`)
    el.classList.add('chamado'); setTimeout(() => el.classList.remove('chamado'), 2400)
  }

  /* ---------- controles ---------- */
  function sincroniza() {
    document.body.dataset.tema = M.est.tema
    document.querySelectorAll('.seg').forEach((s) => {
      const atual = { tema: M.est.tema, modo: M.est.modo, varios: M.est.varios ? '1' : '0' }[s.dataset.g]
      s.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === atual))
    })
    const u = new URLSearchParams()
    if (M.est.tema === 'escuro') u.set('tema', 'escuro')
    if (M.est.modo !== 'normal') u.set('modo', M.est.modo)
    if (M.est.varios) u.set('varios', '1')
    if (M.est.parado) u.set('parado', '1')
    if (M.hist.aberta) u.set('concluidos', '1')
    try { history.replaceState(null, '', '?' + u) } catch (e) { /* abrir por file:// pode recusar */ }
  }
  const aplicar = () => { sincroniza(); atualiza() }
  M.aplicar = aplicar
  const modo = (m) => { M.dom.et.classList.remove('fechada'); M.est.modo = m; aplicar() }
  document.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => {
    const g = b.parentElement.dataset.g
    if (g === 'tema') M.est.tema = b.dataset.v
    if (g === 'modo') M.dom.et.classList.remove('fechada'), (M.est.modo = b.dataset.v)
    if (g === 'varios') { M.est.varios = b.dataset.v === '1'; montaQuadros() }
    aplicar()
  }))
  $('#b-min').onclick = () => modo(M.est.modo === 'min' ? 'normal' : 'min')
  $('#b-max').onclick = () => modo(M.est.modo === 'max' ? 'normal' : 'max')
  $('#b-x').onclick = () => { M.hist.fechar({ semAplicar: true }); M.dom.et.classList.add('fechada'); aplicar() }
  $('#quadros').addEventListener('click', (e) => {
    if (!e.target.closest('.kb')) return
    const fechada = M.dom.et.classList.toggle('fechada')
    if (!fechada && M.est.modo === 'min') M.est.modo = 'normal'
    aplicar()
  })
  $('#cartoes').addEventListener('click', (e) => { const b = e.target.closest('.ex-bt'); if (b) chamar(b.dataset.id) })
  $('#b-pausa').onclick = (e) => { M.est.pausa = !M.est.pausa; e.target.textContent = M.est.pausa ? 'Continuar' : 'Pausar' }
  $('#b-reinicia').onclick = reiniciar

  /* ---------- partida ---------- */
  function reiniciar() {
    M.cards.forEach((c) => { clearTimeout(c.timer); c.el.remove(); c.tr.remove(); c.dot.remove() })
    M.cards = []; M.logs = []; for (const k in byId) delete byId[k]
    rt = 0; pi = 0; n = 0
    criar('c0'); atualiza()
  }
  function montaRegua() {
    const d = M.dom
    E.forEach((e, i) => {
      const el = document.createElement('div')
      el.innerHTML = `<div class="no">${ic('check', 'i-ok')}${ic('alerta', 'i-sino')}${ic('stop', 'i-stop')}</div><div class="nm"></div><span class="n"></span>`
      el.title = e.longo; $('#estacoes').append(el); d.est.push(el)
      const g = document.createElement('i'); g.className = 'guia'; $('#guias').append(g); d.guias.push(g)
      const col = document.createElement('i'); col.className = 'col'; $('#cols').append(col); d.cols.push(col)
      const mn = document.createElement('i'); mn.className = 'mini-no'; mn.style.setProperty('--e', (i / 6) * 100 + '%')
      mn.style.setProperty('--ce', `var(${e.cor})`); $('.mini-tr').append(mn)
    })
  }
  function iniciar() {
    montaRegua(); montaQuadros()
    document.body.classList.toggle('parado', M.est.parado)
    document.body.classList.add('sem-anim')
    criar('c0')
    if (M.est.parado) {
      while (pi < evs.length && evs[pi][0] <= M.PARADO_EM) { rt = evs[pi][0]; disparar(evs[pi++]) }
      rt = M.PARADO_EM
    }
    if (q.get('concluidos') === '1') M.hist.abrir({ foco: false, semAplicar: true })
    sincroniza(); atualiza()
    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('sem-anim')))
    if (!M.est.parado) {
      let ult = performance.now()
      setInterval(() => {
        const t = performance.now(), dt = (t - ult) / 1000; ult = t
        if (M.est.pausa) return
        rt += dt
        let mudou = false
        while (pi < evs.length && evs[pi][0] <= rt) { disparar(evs[pi++]); mudou = true }
        if (mudou) atualiza()
        if (rt > M.FIM) reiniciar()
        tempos()
      }, 100)
    }
    const laco = () => { M.conectar(); requestAnimationFrame(laco) }
    laco()
  }
  iniciar()
})(window.MZ)
