/* Lista de concluídos: abre dentro da própria etiqueta (o mapa dá lugar a ela e a etiqueta cresce o necessário).
   Cada linha: ícone da skill, título, skill · agente, barra empilhada com o tempo de cada etapa, tempo total e a hora
   em que concluiu. Fecha pelo botão "Voltar", pelo Esc ou pelo mesmo botão que abriu. */
(function (M) {
  const E = M.ETAPAS, SK = M.SKILLS, A = M.AGENTES
  const { ic, fmt, fmtLongo, hora } = M
  const $ = (s) => document.querySelector(s)
  const et = $('#etiqueta'), hist = $('#hist'), lista = $('#hi-lista')
  const NOMES = ['Fila', 'Definição', 'Exec.', 'Teste', 'Bloq.', 'Commit'] // nomes curtos da legenda
  const MAX_LISTA = 372 // altura máxima da lista antes de rolar
  let aberta = false, origem = null

  M.hist = { get aberta() { return aberta }, abrir, fechar, render }

  const linha = (f, i) => {
    const tot = f.dur.reduce((a, b) => a + b, 0) || 1
    const ag = A[M.agDe(f)], sk = SK[f.sk]
    const segs = f.dur.map((d, k) => ({ k, d })).filter((s) => s.d >= 1)
    const barra = segs.map((s) => `<i class="sg" data-k="${s.k}" style="--c:var(${E[s.k].cor});--d:${s.d}" title="${E[s.k].nome} · ${fmtLongo(s.d)} · ${Math.round((s.d / tot) * 100)}%"></i>`).join('')
    const leg = segs.map((s) => `<span class="lg" data-k="${s.k}"><i style="--c:var(${E[s.k].cor})"></i>${NOMES[s.k]} ${fmt(s.d)}</span>`).join('')
    return `<li class="hr" style="--i:${i};--ag:var(${ag.cor})">
      <span class="av">${ic(sk.ic)}</span>
      <div class="hr-t"><b>${f.tarefa}</b><small>${sk.nome} · ${ag.nome}</small></div>
      <div class="hr-b"><div class="barra" role="img" aria-label="Tempo por etapa">${barra}</div><div class="leg">${leg}</div></div>
      <div class="hr-n"><b>${fmtLongo(tot)}</b><small>#${f.num} · às ${hora(f.tFim)}</small></div></li>`
  }

  function render(entra) {
    const fs = M.feitos()
    const media = fs.length ? fs.reduce((a, f) => a + f.dur.reduce((x, y) => x + y, 0), 0) / fs.length : 0
    $('#hi-meta').textContent = fs.length ? `${fs.length} ${fs.length === 1 ? 'card' : 'cards'} · média ${fmtLongo(media)}` : ''
    lista.innerHTML = fs.length ? fs.map((f, i) => linha(f, i)).join('') : '<li class="hi-vazio">Nenhum card concluído ainda.</li>'
    if (entra) { lista.classList.add('entra'); setTimeout(() => lista.classList.remove('entra'), 800) }
    lista.scrollTop = entra ? 0 : lista.scrollTop
    hist.style.setProperty('--hh', 46 + Math.min(lista.scrollHeight, MAX_LISTA) + 'px')
  }
  function sinc() {
    for (const b of document.querySelectorAll('#pilha, #et-feitos')) b.setAttribute('aria-expanded', aberta)
  }
  function abrir(o = {}) {
    if (aberta) return
    aberta = true; origem = o.foco === false ? null : document.activeElement
    et.setAttribute('data-hist', ''); hist.inert = false
    render(true); sinc()
    if (!o.semAplicar) M.aplicar()
    if (o.foco !== false) setTimeout(() => $('#hi-volta').focus({ preventScroll: true }), 90)
  }
  function fechar(o = {}) {
    if (!aberta) return
    aberta = false
    et.removeAttribute('data-hist'); hist.inert = true; sinc()
    if (!o.semAplicar) M.aplicar()
    const f = origem; origem = null
    if (f && document.contains(f) && f.offsetParent !== null) f.focus({ preventScroll: true })
  }
  const alterna = () => (aberta ? fechar() : abrir())

  hist.inert = true
  $('#pilha').addEventListener('click', alterna)
  $('#et-feitos').addEventListener('click', alterna)
  $('#mais').addEventListener('click', () => abrir())
  $('#hi-volta').addEventListener('click', () => fechar())
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && aberta) { e.preventDefault(); fechar() } })

  /* passar o mouse numa fatia (ou na legenda) destaca a etapa na barra e na legenda daquela linha */
  lista.addEventListener('mouseover', (e) => {
    const t = e.target.closest('[data-k]'); if (!t) return
    const b = t.closest('.hr-b'); b.classList.add('hl')
    b.querySelectorAll('[data-k]').forEach((x) => x.classList.toggle('dim', x.dataset.k !== t.dataset.k))
  })
  lista.addEventListener('mouseout', (e) => {
    const t = e.target.closest('[data-k]'); if (!t) return
    const b = t.closest('.hr-b'); b.classList.remove('hl'); b.querySelectorAll('.dim').forEach((x) => x.classList.remove('dim'))
  })
})(window.MZ)
