// estado: casa
// T48.6: toda conta logada tem o seu widget no topo, Claude ou Codex; o uso do Codex vem do arquivo da conversa mais
// nova da conta (so leitura). Nenhum agente abre e nada e digitado. Fotos: 1-topo, 2-painel.
;(async () => {
  const { espera } = prova
  const r = { erros: [] }
  const ate = async (condicao, vezes) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return !!condicao()
  }
  try {
    // o uso do Codex chega uns 3 s depois de abrir; o login de cada conta leva alguns segundos
    r.temCodex = await ate(() => !!document.querySelector('.topo-tag-uso [data-uso^="cx:"]'), 120)
    await espera(1500)
    r.widgets = [...document.querySelectorAll('.topo-tag-uso [data-uso]')].map((b) => ({
      conta: b.getAttribute('data-uso'),
      vazio: b.classList.contains('tag-uso-vazia'),
      rotulo: b.getAttribute('aria-label'),
    }))
    await prova.foto('1-topo')
    document.querySelector('.topo-ilha')?.click()
    await ate(() => !!document.querySelector('.ilha-painel'), 20)
    await espera(500)
    r.cotas = [...document.querySelectorAll('.ilha-cota')].map((li) => li.textContent)
    await prova.foto('2-painel')
  } catch (e) {
    r.erros.push(String((e && e.stack) || e))
  }
  r.ok = r.erros.length === 0 && r.temCodex
  return r
})()
