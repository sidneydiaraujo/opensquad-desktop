/* O(s) terminal(is) do Mãozinha da demonstracao: cabecalho, faixa de estado e terminal falso que reage ao kanban. */
window.Quadros = (function () {
  const ico = (n, c = '') => `<svg class="i ${c}"><use href="#i-${n}"/></svg>`;
  const refs = {};
  const COMECO = {
    a: ['<span class="a">›</span> Atualize o cabeçalho do quadro', '<span class="d">• Lendo docs/ESTADO.md</span>', '<span class="d">• Lendo src/renderer/lousa/CabecalhoQuadro.tsx</span>'],
    b: ['<span class="a">›</span> Monte a lista de pedidos', '<span class="d">• Lendo src/pedidos.ts</span>'],
    c: ['<span class="a">›</span> Cubra o pagamento com testes', '<span class="d">• Lendo docs/pagamento.md</span>'],
  };
  const FAIXA = {
    trab: ['s-trab', 'gira', 'Trabalhando', true],
    perm: ['s-esp', 'mao', 'Esperando você', false],
    bloq: ['s-bloq', 'alerta', 'Bloqueado', false],
    ok: ['s-ok', 'ok', 'Concluído', false],
    dorme: ['s-dorme', 'lua', 'Parado', false],
  };

  function html(a, varios) {
    const acoes = `<button class="bt-ic kb" data-acao="kanban" aria-pressed="true" aria-label="Kanban do quadro" title="Kanban do quadro">${ico('kanban')}<span class="kb-ponto"></span></button>`
      + `<button class="bt-ic oculta-compacto" aria-label="Print do terminal" title="Print">${ico('print')}</button>`
      + `<button class="bt-ic oculta-compacto" aria-label="Ampliar" title="Ampliar">${ico('max')}</button>`
      + `<button class="bt-ic" aria-label="Fechar (segure)" title="Segure para fechar">${ico('x')}</button>`;
    const chip = varios ? '' : `<span class="chip-modelo">Opus <span class="esforco"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></span></span>`;
    return `<article class="quadro ${varios ? 'compacto' : ''}" data-ag="${a.id}" style="--cor-ag:var(${a.cor})">
      <div class="aba"><span class="mono">${a.mono}</span>${a.nome}<span class="prov">Claude</span></div>
      <div class="obj">
        <header class="qh"><div class="nome"><b>${a.terminal}</b><small>terminal</small></div><div class="acoes">${acoes}</div></header>
        <div class="faixa-estado s-dorme" data-chip='${chip}'></div>
        <div class="term" aria-live="off"></div>
        ${varios ? '' : `<footer class="envio"><button class="chip">Continue</button><button class="chip">Rode os testes</button><div class="escrever"><span>Escrever para ${a.nome}</span><span class="env">${ico('sobe')}</span></div></footer>`}
      </div>
      ${varios ? '<i class="alca"></i>' : ''}
    </article>`;
  }

  function montar(host, agentes, varios) {
    host.innerHTML = agentes.map((a) => html(a, varios)).join('');
    agentes.forEach((a) => {
      const raiz = host.querySelector(`[data-ag="${a.id}"]`);
      refs[a.id] = { raiz, term: raiz.querySelector('.term'), faixa: raiz.querySelector('.faixa-estado'), max: varios ? 4 : 20 };
      COMECO[a.id].forEach((l) => logar(a.id, l));
      status(a.id, 'dorme', 'esperando uma tarefa');
    });
  }

  function logar(id, linha, classe = '') {
    const r = refs[id];
    if (!r) return;
    const d = document.createElement('div');
    d.className = 'l ' + classe; d.innerHTML = linha;
    r.term.appendChild(d);
    while (r.term.children.length > r.max) r.term.firstElementChild.remove();
  }

  function status(id, tipo, detalhe) {
    const r = refs[id], f = FAIXA[tipo];
    if (!r) return;
    r.faixa.className = 'faixa-estado ' + f[0];
    r.faixa.innerHTML = `<span class="est">${ico(f[1], f[3] ? 'gira' : '')}${f[2]}</span><span class="det">${detalhe}</span>${r.faixa.dataset.chip}`;
  }

  /** O pedido de permissao aparece no terminal, como no Claude Code. */
  function pergunta(id, texto) {
    const r = refs[id];
    if (!r) return;
    r.term.querySelector('.pergunta')?.remove();
    const d = document.createElement('div');
    d.className = 'l pergunta';
    d.innerHTML = `<b class="w">Permissão</b> · ${texto}<small>1. Sim  ·  2. Sim, sempre  ·  3. Não</small>`;
    r.term.appendChild(d);
  }
  function liberar(id) { refs[id]?.term.querySelector('.pergunta')?.remove(); }
  function destacar(id) {
    const p = refs[id]?.term.querySelector('.pergunta');
    if (!p) return;
    p.classList.add('destaque');
    setTimeout(() => p.classList.remove('destaque'), 1600);
  }
  /** Ponto de atencao na tecla do kanban (aparece quando o trilho esta fechado ou minimizado). */
  function aviso(agentesComAviso) { document.querySelectorAll('[data-ag]').forEach((q) => q.querySelector('.kb-ponto').classList.toggle('on', agentesComAviso.has(q.dataset.ag))); }

  return { montar, logar, status, pergunta, liberar, destacar, aviso, ico };
})();
