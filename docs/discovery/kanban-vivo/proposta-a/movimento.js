/*
 * Movimento do Trilho. Tres pecas:
 *  1. a mola: uma curva CSS linear() calculada de uma mola amortecida de verdade (da um leve passar-do-ponto);
 *  2. FLIP: o card troca de faixa no DOM e e animado do lugar antigo para o novo (so transform);
 *  3. o rastro: um traco curto, na cor da etapa de destino, que corre junto do card e apaga.
 * Com prefers-reduced-motion (ou ?reduzir=1) nada disso roda: o estado so troca.
 */
window.Mov = (function () {
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).get('reduzir') === '1';
  const NS = 'http://www.w3.org/2000/svg';

  /** Resposta ao degrau de uma mola amortecida (rigidez k, amortecimento c, massa 1), em CSS linear(). */
  function mola(k = 170, c = 15) {
    const w0 = Math.sqrt(k), z = c / (2 * w0), wd = w0 * Math.sqrt(1 - z * z);
    const x = (t) => 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
    let fim = 0.2;
    for (let t = 0.1; t < 3; t += 0.01) if (Math.abs(1 - x(t)) > 0.004) fim = t;
    fim += 0.02;
    const pontos = Array.from({ length: 44 }, (_, i) => x((i / 43) * fim).toFixed(3));
    return { css: `linear(${pontos.join(', ')})`, ms: Math.round(fim * 1000) };
  }
  let MOLA = mola();
  if (!CSS.supports('animation-timing-function', MOLA.css)) MOLA = { css: 'cubic-bezier(0.34, 1.4, 0.64, 1)', ms: 800 };
  document.documentElement.style.setProperty('--mola', MOLA.css);
  document.documentElement.style.setProperty('--mola-ms', MOLA.ms + 'ms');

  function anima(el, quadros, opcoes) {
    if (reduzido || !el.animate) return null;
    return el.animate(quadros, { duration: MOLA.ms, easing: MOLA.css, ...opcoes });
  }

  const centro = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

  /**
   * Roda `mutar` (que muda o DOM) e anima todo card que mudou de lugar. O `destaque` (o que o agente moveu)
   * leva a mola inteira e um leve giro; os vizinhos, que so se ajeitam, vao um pouco mais rapido.
   * Devolve {de, para} (centros em coordenadas da tela) do destaque, para o rastro.
   */
  function flipar(raiz, mutar, destaque, animar = true) {
    const cards = [...raiz.querySelectorAll('.card')];
    const antes = new Map(cards.map((c) => [c, c.getBoundingClientRect()]));
    if (animar && !reduzido) cards.forEach((c) => c.getAnimations().forEach((a) => a.cancel()));
    mutar();
    if (!animar || reduzido) return null;
    let trilha = null;
    raiz.querySelectorAll('.card').forEach((c) => {
      const a = antes.get(c);
      if (!a) return;
      const d = c.getBoundingClientRect();
      const dx = a.left - d.left, dy = a.top - d.top;
      if (Math.abs(dx) + Math.abs(dy) < 1) return;
      const ele = c === destaque;
      if (ele) {
        trilha = { de: centro(a), para: centro(d) };
        c.classList.add('voando');
      }
      const giro = ele ? Math.max(-3, Math.min(3, dx / 60)) : 0;
      const an = anima(c, [{ transform: `translate(${dx}px, ${dy}px) rotate(${giro}deg)` }, { transform: 'none' }], { duration: ele ? MOLA.ms : MOLA.ms * 0.85 });
      if (an && ele) an.finished.then(() => c.classList.remove('voando'), () => c.classList.remove('voando'));
    });
    return trilha;
  }

  let seq = 0;
  /** O rastro: traco curto na cor da etapa de destino, sincronizado com a mola do card. `congelar`: foto parada. */
  function rastro(camada, trilha, cor, congelar) {
    if (reduzido || !trilha) return;
    const svg = camada.querySelector('svg'), cr = camada.getBoundingClientRect();
    const x0 = trilha.de.x - cr.left, y0 = trilha.de.y - cr.top, x1 = trilha.para.x - cr.left, y1 = trilha.para.y - cr.top;
    const L = Math.hypot(x1 - x0, y1 - y0);
    if (L < 6) return;
    const cauda = Math.min(78, L * 0.55), id = 'rg' + ++seq;
    const g = document.createElementNS(NS, 'linearGradient');
    g.setAttribute('id', id); g.setAttribute('gradientUnits', 'userSpaceOnUse');
    g.setAttribute('x1', x0); g.setAttribute('y1', y0); g.setAttribute('x2', x1); g.setAttribute('y2', y1);
    g.innerHTML = `<stop offset="0" style="stop-color:var(${cor});stop-opacity:0"/><stop offset="1" style="stop-color:var(${cor});stop-opacity:.95"/>`;
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', `M${x0} ${y0}L${x1} ${y1}`);
    p.setAttribute('fill', 'none'); p.setAttribute('stroke', `url(#${id})`);
    p.setAttribute('stroke-width', '7'); p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-dasharray', `${cauda} ${L * 2}`);
    svg.append(g, p);
    const limpar = () => { g.remove(); p.remove(); };
    const corre = p.animate([{ strokeDashoffset: cauda }, { strokeDashoffset: -(L - cauda) }], { duration: MOLA.ms, easing: MOLA.css, fill: 'both' });
    const some = p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: MOLA.ms * 0.55, fill: 'both' });
    if (congelar) { corre.pause(); some.pause(); corre.currentTime = MOLA.ms; some.currentTime = MOLA.ms * 0.55 + 250; } else some.finished.then(limpar, limpar);
  }

  /** Card que nasce: sobe e abre com a mola. */
  const nasce = (el) => anima(el, [{ opacity: 0, transform: 'translateY(10px) scale(0.82)' }, { opacity: 1, transform: 'none' }]);

  /** Tremida curta de quando o card trava (so uma vez). */
  const treme = (el) => anima(el, [{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(-2px)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });

  /** Toque na chegada: anel na cor da etapa e o contador da faixa dando um salto. */
  function chegada(el, contador) {
    if (reduzido) return;
    el.classList.remove('chegou'); void el.offsetWidth; el.classList.add('chegou');
    setTimeout(() => el.classList.remove('chegou'), 950);
    if (contador) { contador.classList.remove('toca'); void contador.offsetWidth; contador.classList.add('toca'); }
  }

  return { reduzido, mola: () => MOLA, anima, flipar, rastro, nasce, treme, chegada };
})();
