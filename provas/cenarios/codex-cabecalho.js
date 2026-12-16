// estado: codex
// T48.7 (D102): o quadro Codex com o que so o Claude tinha. Rodar com `sem-claude` (o quadro abre so o PowerShell: o
// Codex nao roda e nada e digitado). A lista de modelos vem do models_cache.json da conta "Codex pessoal" (so leitura).
// - o cabecalho tem o botao do kanban, e ele abre a etiqueta ao vivo; o celular continua so no Claude;
// - a faixa tem o chip de modelo e esforco; a lista e a da conta e o esforco tem "ultra";
// - escolher outro modelo guarda no quadro (rotulo novo, em cinza: o Codex ainda nao contou) e o main responde
//   "quando parar" (sem estado do Codex, nao reabre).
// Fotos: 1-quadro, 2-modelos, 3-esforco, 4-escolhido, 5-kanban.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const r = { erros: [] }
  window.addEventListener('error', (e) => r.erros.push(String(e.message)))
  const ate = async (condicao, vezes = 40) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return !!condicao()
  }
  const itens = () => todos('.conta-menu .conta-menu-item').map((b) => b.textContent.replace('✓', '').trim())
  const fecharMenu = async () => {
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    await ate(() => !q('.conta-menu'), 8)
  }
  try {
    r.temQuadro = await ate(() => !!q('[data-id="x1"] .cabecalho-quadro, .react-flow__node[data-id="x1"]'), 80)
    r.chip = await ate(() => todos('.chip-modelo .quadro-modelo').length === 2, 60)
    r.kanban = !!q('.quadro-kanban')
    r.celular = !!q('.quadro-celular, [aria-label*="celular" i]')
    await espera(800)
    await prova.foto('1-quadro')

    const [modelo, esforco] = todos('.chip-modelo .quadro-modelo')
    r.rotuloAntes = modelo?.textContent.trim()
    modelo?.click()
    await ate(() => itens().length > 0, 20)
    r.modelos = itens()
    await prova.foto('2-modelos')
    await fecharMenu()

    esforco?.click()
    await ate(() => itens().length > 0, 20)
    r.esforcos = itens()
    await prova.foto('3-esforco')
    await fecharMenu()

    // escolhe o segundo modelo da lista: guarda no quadro e espera o Codex parar
    modelo?.click()
    await ate(() => itens().length > 1, 20)
    const segundo = todos('.conta-menu .conta-menu-item')[1]
    r.escolhido = segundo?.textContent.trim()
    segundo?.click()
    await espera(1500)
    r.rotuloDepois = modelo?.textContent.trim()
    r.cinza = modelo?.classList.contains('quadro-modelo-guardado')
    r.dica = modelo?.getAttribute('title')
    await prova.foto('4-escolhido')

    q('.quadro-kanban')?.click()
    r.etiqueta = await ate(() => !!q('.kv-mini, .kv-etiqueta, [class*="kv-"]'), 20)
    await espera(800)
    await prova.foto('5-kanban')
  } catch (e) {
    r.erros.push(String((e && e.stack) || e))
  }
  r.ok =
    r.erros.length === 0 &&
    r.chip &&
    r.kanban &&
    !r.celular &&
    (r.modelos?.length ?? 0) > 1 &&
    (r.esforcos ?? []).includes('ultra') &&
    r.rotuloDepois === r.escolhido &&
    r.etiqueta
  return r
})()
