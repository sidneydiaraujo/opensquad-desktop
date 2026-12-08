/* Luvinha aberta em 3D (proposta C).
   O modelo é uma palma em placa e cinco dedos em cápsula. A cada quadro o modelo é girado, projetado em
   perspectiva e redesenhado em SVG. Não há camadas CSS 3D: o navegador não transforma nada em imagem, então a
   borda fica nítida em qualquer ângulo e em qualquer tamanho. A luz é fixa; quem gira é a mão. */
(() => {
  const rad = d => d * Math.PI / 180;
  const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + (a[2] || 0) * (b[2] || 0);

  /* Dedos: base (x, y, z), inclinação em graus (+ para a direita), comprimento, raio e quanto a ponta avança
     para quem olha (mão relaxada, não espalmada). O último é o polegar. */
  const DEDOS = [
    { x: -.34, y: .03, zb: 0, a: -14, c: .70, r: .135, z: .13 },
    { x: -.11, y: .08, zb: 0, a: -4, c: .80, r: .14, z: .11 },
    { x: .13, y: .05, zb: 0, a: 8, c: .72, r: .135, z: .11 },
    { x: .35, y: -.04, zb: 0, a: 22, c: .55, r: .12, z: .13 },
    { x: -.40, y: -.42, zb: .05, a: -62, c: .55, r: .15, z: .30 },
  ];
  const PALMA = { cy: -.36, w: .98, h: .92, r: .34, t: .30 };
  const POSE = { giro: -28, inclina: 11, rola: -5 };   // repouso em três quartos, visto um pouco de cima
  const LUZ = norm([-.45, .7, .55]);                   // vem de cima, da esquerda e da frente
  const LUZ2 = norm([LUZ[0], -LUZ[1]]);                // a mesma luz no plano da tela (y para baixo)
  const D = 7, K = 27, CX = 32, CY = 33.5, TINTA = '#16171A';
  const PERIODO = 7000, PARADA = .72;

  /* Tamanho óptico: em 24 px ou menos os dedos abrem mais e engrossam, para sobrar espaço entre eles */
  const modelo = pequeno => pequeno
    ? { dedos: DEDOS.map((d, i) => ({ ...d, a: i === 4 ? d.a : d.a * 1.6, x: d.x * 1.08, r: d.r * 1.12 })), palma: PALMA }
    : { dedos: DEDOS, palma: PALMA };

  const girar = (p, th, ph, ro) => {
    let [x, y, z] = p, c = Math.cos(ro), s = Math.sin(ro);
    [x, y] = [x * c - y * s, x * s + y * c];
    c = Math.cos(th); s = Math.sin(th);
    [x, z] = [x * c + z * s, -x * s + z * c];
    c = Math.cos(ph); s = Math.sin(ph);
    [y, z] = [y * c - z * s, y * s + z * c];
    return [x, y, z];
  };
  const projetar = (p, dy) => { const k = D / (D - p[2]); return [CX + K * p[0] * k, CY + dy - K * p[1] * k, k]; };

  /* Tom do material: 0 = sombra mais funda, 1 = branco */
  const tom = t => {
    t = Math.max(0, Math.min(1, t));
    const a = [0x8C, 0x96, 0xA2], c = a.map(v => Math.round(v + (255 - v) * t));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  };

  const caminho = pts => 'M' + pts.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z';
  const circulo = (c, r, n = 24) => Array.from({ length: n }, (_, i) => {
    const t = 2 * Math.PI * i / n; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)];
  });

  /* Contorno de uma cápsula vista em perspectiva: o envelope de dois círculos */
  const capsula = (a, ra, b, rb) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
    if (L < Math.abs(ra - rb) + 1e-6) return ra > rb ? circulo(a, ra) : circulo(b, rb);
    const f = Math.atan2(dy, dx), g = Math.acos((ra - rb) / L), N = 14, pts = [];
    for (let i = 0; i <= N; i++) { const t = f - g + 2 * g * i / N; pts.push([b[0] + rb * Math.cos(t), b[1] + rb * Math.sin(t)]); }
    for (let i = 0; i <= N; i++) { const t = f + g + (2 * Math.PI - 2 * g) * i / N; pts.push([a[0] + ra * Math.cos(t), a[1] + ra * Math.sin(t)]); }
    return pts;
  };

  /* Envoltória convexa (cadeia monótona) */
  const envoltoria = pts => {
    const p = pts.slice().sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    const cruz = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    for (const q of p) { while (lo.length > 1 && cruz(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.reverse()) { while (hi.length > 1 && cruz(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  };

  const retanguloArredondado = ({ cy, w, h, r }, z) => {
    const pts = [], cs = [[w / 2 - r, cy + h / 2 - r, 0], [-w / 2 + r, cy + h / 2 - r, 90], [-w / 2 + r, cy - h / 2 + r, 180], [w / 2 - r, cy - h / 2 + r, 270]];
    for (const [x, y, a0] of cs) for (let i = 0; i <= 9; i++) {
      const t = rad(a0 + 90 * i / 9); pts.push([x + r * Math.cos(t), y + r * Math.sin(t), z]);
    }
    return pts;
  };

  let seq = 0;
  /* Monta o SVG de um quadro. th = giro em graus além da pose; salto = 0..1 (a mão sobe um pouco ao girar) */
  const desenhar = (id, tamanho, th, salto) => {
    const pequeno = tamanho <= 24, { dedos, palma } = modelo(pequeno);
    const T = rad(POSE.giro + th), P = rad(POSE.inclina), R = rad(POSE.rola);
    const g = p => girar(p, T, P, R), dy = -2.2 * salto;
    const px = tamanho >= 48 ? 1.15 : tamanho >= 28 ? 1 : .95;   // contorno medido em pixels da tela
    const w = px * 64 / tamanho;
    const itens = [], defs = [], todos = [];

    /* Palma: as duas faces, a envoltória dá a borda da placa */
    const frente = retanguloArredondado(palma, palma.t / 2).map(g), tras = retanguloArredondado(palma, -palma.t / 2).map(g);
    const pf = frente.map(p => projetar(p, dy)), pt = tras.map(p => projetar(p, dy));
    todos.push(...pf, ...pt);
    const nF = g([0, 0, 1]), cF = g([0, palma.cy, palma.t / 2]);
    const veFrente = dot(nF, [-cF[0], -cF[1], D - cF[2]]) > 0;
    const n = veFrente ? nF : nF.map(v => -v), face = veFrente ? pf : pt;
    const luzFace = Math.max(0, dot(n, LUZ));
    const cen = face.reduce((s, p) => [s[0] + p[0] / face.length, s[1] + p[1] / face.length], [0, 0]);
    const gP = `${id}p`, gB = `${id}b`, Rf = 20;
    defs.push(`<linearGradient id="${gP}" gradientUnits="userSpaceOnUse" x1="${(cen[0] + LUZ2[0] * Rf).toFixed(2)}" y1="${(cen[1] + LUZ2[1] * Rf).toFixed(2)}" x2="${(cen[0] - LUZ2[0] * Rf).toFixed(2)}" y2="${(cen[1] - LUZ2[1] * Rf).toFixed(2)}"><stop offset="0" stop-color="${tom(.86 + .2 * luzFace)}"/><stop offset=".55" stop-color="${tom(.8 + .2 * luzFace)}"/><stop offset="1" stop-color="${tom(.56 + .24 * luzFace)}"/></linearGradient>`);
    defs.push(`<linearGradient id="${gB}" gradientUnits="userSpaceOnUse" x1="${(cen[0] + LUZ2[0] * Rf).toFixed(2)}" y1="${(cen[1] + LUZ2[1] * Rf).toFixed(2)}" x2="${(cen[0] - LUZ2[0] * Rf).toFixed(2)}" y2="${(cen[1] - LUZ2[1] * Rf).toFixed(2)}"><stop offset="0" stop-color="${tom(.72)}"/><stop offset="1" stop-color="${tom(.38)}"/></linearGradient>`);
    const borda = caminho(envoltoria([...pf, ...pt]));
    const faceVisivel = Math.abs(dot(n, norm([-cF[0], -cF[1], D - cF[2]]))) > .04;
    itens.push({ z: g([0, palma.cy, 0])[2], silhueta: [borda], svg: `<path d="${borda}" fill="url(#${gB})"/>` + (faceVisivel ? `<path d="${caminho(face)}" fill="url(#${gP})"/>` : '') });

    /* Dedos */
    dedos.forEach((d, i) => {
      const a = rad(d.a), base = g([d.x, d.y, d.zb]), ponta = g([d.x + d.c * Math.sin(a), d.y + d.c * Math.cos(a), d.z]);
      const pb = projetar(base, dy), pp = projetar(ponta, dy), rb = K * d.r * pb[2], rp = K * d.r * pp[2] * .96;
      const contorno = capsula(pb, rb, pp, rp);
      todos.push(...contorno);
      const L = Math.hypot(pp[0] - pb[0], pp[1] - pb[1]) || 1;
      let nn = [-(pp[1] - pb[1]) / L, (pp[0] - pb[0]) / L];
      if (dot(nn, LUZ2) < 0) nn = nn.map(v => -v);
      const eixo = norm([ponta[0] - base[0], ponta[1] - base[1], ponta[2] - base[2]]);
      const luz = Math.sqrt(Math.max(0, 1 - dot(eixo, LUZ) ** 2));
      const m = [(pb[0] + pp[0]) / 2, (pb[1] + pp[1]) / 2], rm = (rb + rp) / 2, gd = `${id}d${i}`;
      defs.push(`<linearGradient id="${gd}" gradientUnits="userSpaceOnUse" x1="${(m[0] + nn[0] * rm).toFixed(2)}" y1="${(m[1] + nn[1] * rm).toFixed(2)}" x2="${(m[0] - nn[0] * rm).toFixed(2)}" y2="${(m[1] - nn[1] * rm).toFixed(2)}"><stop offset="0" stop-color="${tom(.74 + .2 * luz)}"/><stop offset=".3" stop-color="${tom(1)}"/><stop offset=".68" stop-color="${tom(.82)}"/><stop offset="1" stop-color="${tom(.5)}"/></linearGradient>`);
      const dc = caminho(contorno);
      itens.push({ z: (base[2] + ponta[2]) / 2 + .02, silhueta: [dc], svg: `<path d="${dc}" fill="url(#${gd})"/>` });
    });

    itens.sort((u, v) => u.z - v.z);
    const xs = todos.map(p => p[0]), largura = Math.max(...xs) - Math.min(...xs), meio = (Math.max(...xs) + Math.min(...xs)) / 2;
    const linhaFina = tamanho >= 28 ? `stroke="${TINTA}" stroke-opacity=".3" stroke-width="${(w * .7).toFixed(2)}" stroke-linejoin="round"` : '';
    const sombra = pequeno ? '' : (() => {
      const gs = `${id}s`;
      defs.push(`<radialGradient id="${gs}"><stop offset="0" stop-color="#14161C" stop-opacity="${(.3 - .12 * salto).toFixed(3)}"/><stop offset="1" stop-color="#14161C" stop-opacity="0"/></radialGradient>`);
      return `<ellipse cx="${meio.toFixed(2)}" cy="59.5" rx="${(largura * .46 * (1 - .18 * salto)).toFixed(2)}" ry="2.8" fill="url(#${gs})"/>`;
    })();
    return `<defs>${defs.join('')}</defs>${sombra}`
      + `<g fill="${TINTA}" stroke="${TINTA}" stroke-width="${(2 * w).toFixed(2)}" stroke-linejoin="round">${itens.flatMap(it => it.silhueta).map(d => `<path d="${d}"/>`).join('')}</g>`
      + `<g ${linhaFina}>${itens.map(it => it.svg).join('')}</g>`;
  };

  /* Instâncias e o laço de animação (um só para todas, para girarem juntas) */
  const vivas = new Map();
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  const suave = u => u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;

  const montar = el => {
    const tamanho = parseFloat(getComputedStyle(el).getPropertyValue('--s')) || 30;
    el.innerHTML = '<svg viewBox="0 0 64 64" overflow="visible" shape-rendering="geometricPrecision" aria-hidden="true"></svg>';
    const fixa = el.dataset.angulo != null ? +el.dataset.angulo : null;
    vivas.set(el, { svg: el.firstChild, tamanho, id: 'l3d' + (seq++) + '-', fixa, parada: el.classList.contains('parada'), chave: '' });
    quadro(performance.now());
  };
  const soltar = el => vivas.delete(el);

  const quadro = agora => {
    const fase = (agora % PERIODO) / PERIODO, u = fase < PARADA ? 0 : suave((fase - PARADA) / (1 - PARADA));
    for (const [el, v] of vivas) {
      if (!el.isConnected) { vivas.delete(el); continue; }
      const anima = v.fixa == null && !v.parada && !semMovimento.matches && v.tamanho > 16;
      const th = v.fixa != null ? v.fixa : anima ? 360 * u : 0, salto = anima ? Math.sin(Math.PI * u) : 0;
      const chave = th.toFixed(2) + '|' + salto.toFixed(3);
      if (chave === v.chave) continue;   // parada: não redesenha à toa
      v.chave = chave;
      v.svg.innerHTML = desenhar(v.id, v.tamanho, th, salto);
    }
  };
  const laco = t => { quadro(t); requestAnimationFrame(laco); };
  requestAnimationFrame(laco);

  window.Luva3D = { montar, soltar };
})();
