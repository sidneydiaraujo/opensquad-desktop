/* Proposta A, "Trilho": monta o dock, roda o roteiro (dados.js) e liga o movimento (movimento.js). */
(function () {
  const D = Dados, ico = Quadros.ico;
  const q = new URLSearchParams(location.search);
  const cfg = {
    tema: q.get('tema') === 'escuro' ? 'escuro' : 'claro',
    modo: ['min', 'max'].includes(q.get('modo')) ? q.get('modo') : 'normal',
    varios: q.get('varios') === '1',
    parado: q.get('parado') === '1',
  };
  const DEF = Object.fromEntries(D.CARDS.map((c) => [c.id, c]));
  const ETAPA = Object.fromEntries(D.ETAPAS.map((e) => [e.id, e]));
  const ROTULO = { pend: 'Na fila', trab: 'Trabalhando', perm: 'Permissão', bloq: 'Bloqueado', aguarda: 'Espera você', fim: 'Concluído' };
  const ICONE = { pend: 'fila', trab: 'gira', perm: 'mao', bloq: 'alerta', aguarda: 'commit', fim: 'ok' };
  const S = { cards: new Map(), t: 0, i: 0, ev: [], pausado: cfg.parado, ultimo: null, ultimoMov: null, ultimoDoAg: {}, copiaFoco: null };
  const $ = (s, r = document) => r.querySelector(s);
  const fmt = (s) => { s = Math.round(s); return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`; };
  let conj, trilho, camada, agentes;

  /* ---------- montagem ---------- */
  function htmlTrilho() {
    const etapas = D.ETAPAS.map((e) => `<section class="etapa" data-e="${e.id}" style="--cor:var(${e.cor})">
      <header class="e-cab"><div class="nome" title="${e.nome}"><span class="curto">${e.curto}</span><span class="longo">${e.nome}</span></div><span class="e-n">0</span></header>
      <div class="pilha"></div></section>`).join('');
    const pontos = D.ETAPAS.map((e) => `<div class="m-p zero" data-e="${e.id}" style="--cor:var(${e.cor})"><i></i><span>${e.curto}</span><b>0</b></div>`).join('');
    return `<button class="puxador" data-acao="puxador" aria-label="Minimizar ou expandir o kanban"></button>
    <div class="vista vista-cheia">
      <header class="t-cab"><span class="logo">${ico('kanban')}</span>
        <div class="nome"><b>Kanban ao vivo</b><small><i class="vivo"></i><span id="sub"></span></small></div>
        <div class="avatares">${agentes.map((a) => `<span class="av" style="--cor-ag:var(${a.cor})" title="${a.terminal}">${a.mono}</span>`).join('')}</div>
        <button class="voltar" data-acao="normal">${ico('term')}Voltar ao terminal</button>
        <button class="bt-ic" data-acao="min" aria-label="Minimizar" title="Minimizar">${ico('min')}</button>
        <button class="bt-ic" data-acao="max" aria-label="Maximizar" title="Maximizar">${ico('max')}</button>
      </header>
      <div class="etapas-caixa"><div class="etapas">${etapas}</div><div class="camada-rastro"><svg></svg></div></div>
    </div>
    <div class="vista vista-min">
      <div class="m-topo"><b>Kanban</b><button class="bt-ic" data-acao="normal" aria-label="Expandir" title="Expandir">${ico('max')}</button></div>
      <div class="m-lista">${pontos}<i class="m-rastro"></i><i class="m-orb"></i></div>
      <div class="m-foco"><small>Em foco</small><div id="m-card"></div></div>
    </div>`;
  }

  function htmlCard(d) {
    const a = D.AGENTES[d.ag];
    return `<article class="card" data-id="${d.id}" style="--cor-ag:var(${a.cor})">
      <div class="c-topo"><span class="av" title="${a.terminal}">${a.mono}</span><b class="c-skill" title="${d.skill}">${d.skill}</b><span class="c-ic"></span></div>
      <div class="c-corpo"><div><p class="c-tarefa">${d.tarefa}</p><span class="c-terminal">${ico('term')} ${a.terminal}</span></div></div>
      <div class="c-extra"></div>
      <div class="c-trajeto">${D.ETAPAS.map((e) => `<i style="--cor-t:var(${e.cor})"></i>`).join('')}</div>
      <div class="c-pe"><span><span class="c-rel"></span><span class="t"></span></span><span class="c-estado"></span></div>
    </article>`;
  }
  function fabricar(c, classe = '') {
    const t = document.createElement('template');
    t.innerHTML = htmlCard(c).trim();
    const el = t.content.firstElementChild;
    if (classe) el.classList.add(classe);
    return el;
  }

  /* ---------- card ---------- */
  function pintar(c) {
    const el = c.el, s = c.estado;
    el.dataset.s = s; el.dataset.e = c.etapa;
    const ic = $('.c-ic', el);
    ic.innerHTML = ico(ICONE[s]); ic.classList.toggle('gira-icone', s === 'trab');
    $('.c-extra', el).innerHTML = s === 'perm'
      ? `<span class="c-pedido">${c.extra}</span><button class="btn-ver" data-ver="${c.id}">${ico('term')}Ver no terminal</button>`
      : s === 'bloq' ? `<span class="c-motivo" title="${c.extra}">${ico('alerta')}<span>${c.extra}</span></span>` : '';
    $('.c-estado', el).textContent = ROTULO[s];
    const k = D.ETAPAS.findIndex((e) => e.id === c.etapa);
    el.querySelectorAll('.c-trajeto i').forEach((i, n) => i.classList.toggle('feito', n <= k));
    $('.c-rel', el).innerHTML = ico(s === 'fim' ? 'check' : 'relogio');
    tempo(c);
  }
  function tempo(c) {
    $('.t', c.el).textContent = fmt(c.estado === 'fim' ? c.total : (S.t - c.t0) * D.ESCALA);
  }

  /* ---------- contagens, estado do agente, foco do minimizado ---------- */
  function contar() {
    const n = {};
    S.cards.forEach((c) => { n[c.etapa] = (n[c.etapa] || 0) + 1; });
    D.ETAPAS.forEach((e) => {
      const k = n[e.id] || 0, nn = $(`.etapa[data-e="${e.id}"] .e-n`, trilho), m = $(`.m-p[data-e="${e.id}"]`, trilho);
      if (nn.textContent !== String(k)) nn.textContent = k;
      $('b', m).textContent = k; m.classList.toggle('zero', !k);
    });
    const ativos = S.cards.size - (n.fim || 0);
    $('#sub').textContent = `ao vivo · ${cfg.varios ? '3 terminais · ' : ''}${ativos} em andamento`;
    const atencao = new Set([...S.cards.values()].filter((c) => c.estado === 'perm' || c.estado === 'bloq').map((c) => c.ag));
    Quadros.aviso(cfg.modo === 'min' || conj.classList.contains('fechado') ? atencao : new Set());
  }

  function statusDoAgente(id) {
    const meus = [...S.cards.values()].filter((c) => c.ag === id);
    const perm = meus.find((c) => c.estado === 'perm');
    if (perm) return Quadros.status(id, 'perm', `Permissão · ${perm.extra}`);
    const rec = S.ultimoDoAg[id] && S.cards.get(S.ultimoDoAg[id]);
    const trab = (rec && rec.estado === 'trab' && rec) || meus.find((c) => c.estado === 'trab');
    if (trab) return Quadros.status(id, 'trab', `${ETAPA[trab.etapa].curto} · ${trab.tarefa}`);
    const bloq = meus.find((c) => c.estado === 'bloq');
    if (bloq) return Quadros.status(id, 'bloq', bloq.extra);
    if (meus.some((c) => c.estado === 'fim')) return Quadros.status(id, 'ok', 'tudo entregue por enquanto');
    Quadros.status(id, 'dorme', 'esperando uma tarefa');
  }

  function renderMin() {
    const todos = [...S.cards.values()];
    const foco = todos.find((c) => c.estado === 'perm') || todos.find((c) => c.estado === 'bloq') || S.cards.get(S.ultimo) || todos[0];
    const alvo = $('#m-card');
    alvo.innerHTML = ''; S.copiaFoco = null;
    document.querySelectorAll('.m-p').forEach((m) => m.classList.toggle('foco', !!foco && m.dataset.e === foco.etapa));
    if (!foco) return;
    const copia = { ...foco, el: fabricar(foco, 'mini') };
    copia.el.style.setProperty('--cor', `var(${ETAPA[foco.etapa].cor})`);
    alvo.appendChild(copia.el); pintar(copia); S.copiaFoco = copia;
  }

  /** O pontinho que corre de uma etapa para a outra no minimizado, deixando um traco curto. */
  function orbe(de, para) {
    if (Mov.reduzido || de === para) return;
    const ix = (id) => D.ETAPAS.findIndex((e) => e.id === id), y0 = ix(de) * 29, y1 = ix(para) * 29, cor = `var(${ETAPA[para].cor})`;
    const orb = $('.m-orb', trilho), tr = $('.m-rastro', trilho), desce = y1 > y0, ms = Mov.mola().ms;
    orb.style.setProperty('--cor', cor); tr.style.setProperty('--cor', cor);
    tr.style.top = Math.min(y0, y1) + 14.5 + 'px'; tr.style.height = Math.abs(y1 - y0) + 'px';
    tr.style.transformOrigin = desce ? 'top' : 'bottom';
    tr.style.background = `linear-gradient(${desce ? 'transparent, ' + cor : cor + ', transparent'})`;
    Mov.anima(orb, [{ opacity: 1, transform: `translateY(${y0}px)` }, { opacity: 1, transform: `translateY(${y1}px)` }], { fill: 'both' });
    Mov.anima(orb, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: ms, easing: 'ease-out', fill: 'both' });
    Mov.anima(tr, [{ opacity: 1, transform: 'scaleY(0)' }, { opacity: 1, transform: 'scaleY(1)' }], { fill: 'both' });
    Mov.anima(tr, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: ms * 0.6, easing: 'ease-out', fill: 'both' });
  }

  /* ---------- um evento do roteiro ---------- */
  function aplicar(ev, animado) {
    const def = DEF[ev.id], etapa = ETAPA[ev.etapa], a = D.AGENTES[ev.ag];
    let c = S.cards.get(ev.id);
    const novo = !c, antiga = c && c.etapa, estadoAntigo = c && c.estado;
    if (novo) {
      c = { ...def, t0: ev.t, el: fabricar(def) };
      S.cards.set(ev.id, c);
    }
    const mudou = !novo && antiga !== ev.etapa;
    if (mudou) { S.ultimoMov = ev.id; c.de = antiga; }
    const fazer = () => {
      c.etapa = ev.etapa; c.estado = ev.estado; c.extra = ev.extra;
      if (ev.estado === 'fim') c.total = (ev.t - c.t0) * D.ESCALA;
      pintar(c);
      $(`.etapa[data-e="${ev.etapa}"] .pilha`, trilho).appendChild(c.el);
    };
    const anima = animado && cfg.modo !== 'min';
    const trilha = Mov.flipar($('.etapas', trilho), fazer, mudou ? c.el : null, anima);
    S.ultimo = ev.id; S.ultimoDoAg[ev.ag] = ev.id;
    contar();
    if (animado) {
      if (novo && anima) Mov.nasce(c.el);
      if (mudou && anima) { Mov.rastro(camada, trilha, etapa.cor); Mov.chegada(c.el, $(`.etapa[data-e="${ev.etapa}"] .e-n`, trilho)); }
      if (ev.estado === 'bloq' && estadoAntigo !== 'bloq' && anima) setTimeout(() => Mov.treme(c.el), Mov.mola().ms * 0.7);
      if (mudou && cfg.modo === 'min') orbe(antiga, ev.etapa);
    }
    // o terminal acompanha o que o kanban mostra
    if (novo) Quadros.logar(ev.ag, `<span class="d">• KANBAN.md: novo card</span>`);
    else if (mudou) Quadros.logar(ev.ag, `<span class="o">●</span> ${def.skill} <span class="d">→ ${etapa.curto}</span>`);
    if (ev.estado === 'perm') Quadros.pergunta(ev.ag, `<code>${ev.extra}</code>?`);
    if (estadoAntigo === 'perm' && ev.estado !== 'perm') { Quadros.liberar(ev.ag); Quadros.logar(ev.ag, '<span class="o">✓</span> permitido pelo usuário'); }
    if (ev.estado === 'bloq' && estadoAntigo !== 'bloq') Quadros.logar(ev.ag, `<span class="w">!</span> parei: ${ev.extra.toLowerCase()}`);
    statusDoAgente(ev.ag);
    renderMin();
  }

  /* ---------- relogio da simulacao ---------- */
  function limpar() {
    S.cards.clear(); S.i = 0; S.t = 0; S.ultimo = null; S.ultimoMov = null; S.ultimoDoAg = {};
    trilho.querySelectorAll('.pilha').forEach((p) => { p.innerHTML = ''; });
    Quadros.montar($('#quadros'), agentes, cfg.varios);
    agentes.forEach((a) => statusDoAgente(a.id));
    marcar();
  }
  function avancar(dt) {
    if (S.pausado) return;
    S.t += dt;
    while (S.i < S.ev.length && S.ev[S.i].t <= S.t) aplicar(S.ev[S.i++], true);
    if (S.t > D.FIM + 4) {
      S.pausado = true;
      const caixa = $('.etapas', trilho);
      caixa.style.transition = 'opacity .3s'; caixa.style.opacity = 0;
      setTimeout(() => { limpar(); caixa.style.opacity = 1; S.pausado = marcaPausa; }, 350);
    }
  }
  let marcaPausa = cfg.parado, antes = performance.now();
  setInterval(() => {
    const agora = performance.now();
    avancar(Math.min(0.25, (agora - antes) / 1000)); antes = agora;
  }, 50);
  setInterval(() => {
    if (S.pausado && cfg.parado) return;
    S.cards.forEach(tempo);
    if (S.copiaFoco) tempo(S.copiaFoco);
  }, 1000);

  /* ---------- modo, tema, barra, cliques ---------- */
  function url() {
    const p = new URLSearchParams();
    if (cfg.tema === 'escuro') p.set('tema', 'escuro');
    if (cfg.modo !== 'normal') p.set('modo', cfg.modo);
    if (cfg.varios) p.set('varios', '1');
    if (cfg.parado) p.set('parado', '1');
    return p.toString() ? '?' + p : location.pathname;
  }
  function marcar() {
    document.body.dataset.tema = cfg.tema;
    conj.classList.toggle('min', cfg.modo === 'min');
    conj.classList.toggle('max', cfg.modo === 'max');
    document.querySelectorAll('.barra [data-g]').forEach((b) => {
      const v = { modo: cfg.modo, tema: cfg.tema, varios: cfg.varios ? '1' : '0' }[b.dataset.g];
      b.classList.toggle('on', b.dataset.v === v);
    });
    document.querySelector('.barra [data-a="pausa"]').textContent = S.pausado ? 'Continuar' : 'Pausar';
    document.querySelectorAll('.kb').forEach((k) => k.setAttribute('aria-pressed', String(!conj.classList.contains('fechado'))));
    try { history.replaceState(null, '', url()); } catch (e) { /* file:// sem permissao: so nao atualiza a barra de enderecos */ }
    contar(); renderMin();
  }
  function modo(m) { cfg.modo = m; conj.classList.remove('fechado'); marcar(); }

  document.addEventListener('click', (e) => {
    const ver = e.target.closest('[data-ver]');
    if (ver) return Quadros.destacar(DEF[ver.dataset.ver].ag);
    const acao = e.target.closest('[data-acao]')?.dataset.acao;
    if (acao === 'kanban') { if (cfg.modo === 'max') cfg.modo = 'normal'; conj.classList.toggle('fechado'); return marcar(); }
    if (acao === 'puxador') return modo(cfg.modo === 'min' ? 'normal' : 'min');
    if (acao) return modo(acao);
    const g = e.target.closest('[data-g]');
    if (g) {
      if (g.dataset.g === 'modo') modo(g.dataset.v);
      if (g.dataset.g === 'tema') { cfg.tema = g.dataset.v; marcar(); }
      if (g.dataset.g === 'varios') { cfg.varios = g.dataset.v === '1'; location.search = url(); }
    }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'pausa') { S.pausado = !S.pausado; marcaPausa = S.pausado; antes = performance.now(); marcar(); }
    if (a === 'reiniciar') { limpar(); S.pausado = false; marcaPausa = false; marcar(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cfg.modo === 'max') modo('normal'); });

  /* ---------- a dica: o card inteiro ao passar o mouse (as faixas sao estreitas) ---------- */
  const dica = document.createElement('div');
  dica.className = 'dica'; document.body.appendChild(dica);
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest('.etapas .card'), c = el && S.cards.get(el.dataset.id);
    if (!c || cfg.modo === 'max') return dica.classList.remove('on');
    const a = D.AGENTES[c.ag];
    dica.innerHTML = `<b>${c.skill}</b><p>${c.tarefa}</p>`
      + (c.estado === 'perm' ? `<p class="mono-p">${c.extra}</p>` : c.estado === 'bloq' ? `<p class="perigo-p">${c.extra}</p>` : '')
      + `<small><span class="av" style="--cor-ag:var(${a.cor});display:grid">${a.mono}</span>${a.terminal} · ${ETAPA[c.etapa].nome}<br>${ROTULO[c.estado]} · ${$('.t', el).textContent}</small>`;
    const r = el.getBoundingClientRect(), esq = r.right + 12 + 232 > innerWidth;
    dica.style.left = (esq ? r.left - 12 - 232 : r.right + 12) + 'px';
    dica.style.top = Math.max(8, Math.min(r.top, innerHeight - 190)) + 'px';
    dica.classList.add('on');
  });
  document.addEventListener('mouseout', (e) => { if (!e.relatedTarget || !e.relatedTarget.closest?.('.card')) dica.classList.remove('on'); });

  /* ---------- partida ---------- */
  function iniciar() {
    agentes = cfg.varios ? [D.AGENTES.a, D.AGENTES.b, D.AGENTES.c] : [D.AGENTES.a];
    conj = $('#conjunto'); conj.classList.toggle('varios', cfg.varios);
    $('#quadros').innerHTML = '';
    Quadros.montar($('#quadros'), agentes, cfg.varios);
    trilho = $('#trilho'); trilho.innerHTML = htmlTrilho(); camada = $('.camada-rastro', trilho);
    S.ev = D.eventos(cfg.varios);
    document.body.classList.toggle('rm', Mov.reduzido);
    document.body.classList.add('sem-t');
    marcar();
    if (cfg.parado) {
      S.ev.filter((ev) => ev.t <= D.T_SNAP).forEach((ev) => { S.i++; aplicar(ev, false); });
      S.t = D.T_SNAP; renderMin();
      S.cards.forEach(tempo);
      congelar();
    }
    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('sem-t')));
  }

  /** Foto parada: o card que acabou de chegar fica com o rastro e o anel congelados no meio do gesto. */
  function congelar() {
    requestAnimationFrame(() => {
      const c = S.cards.get(S.ultimoMov);
      if (!c || cfg.modo === 'min') return;
      const r = c.el.getBoundingClientRect(), ant = $(`.etapa[data-e="${c.de}"]`, trilho).getBoundingClientRect();
      Mov.rastro(camada, { de: { x: ant.right - 24, y: r.top + r.height / 2 }, para: { x: r.left + 3, y: r.top + r.height / 2 } }, ETAPA[c.etapa].cor, true);
      c.el.classList.add('chegou-parado');
    });
  }
  iniciar();
})();
