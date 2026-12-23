// estado: preparo
// Fatia 51 (D105), COM CLAUDE E CODEX DE VERDADE (contas pessoais; nenhuma mensagem). Pasta nova, os dois perguntam se
// confiam nela: a tela "Estamos preparando tudo" cobre o terminal, o Mãozinha responde a pergunta sozinho e a tela sai
// quando o agente esta pronto. O comando longo nunca aparece no terminal. Digitado enquanto abre chega depois.
// Fotos: 1-abrindo, 2-confiando, 3-ligando (as que der tempo), 4-pronto.
;(async () => {
  const { espera } = prova
  const r = { erros: [], fases: { a1: [], x1: [] } }
  const inicio = performance.now()
  const texto = (id) => [...document.querySelectorAll(`[data-quadro="${id}"] .xterm-rows > div`)].map((d) => d.textContent).join('\n')
  const capa = (id) => document.querySelector(`[data-quadro="${id}"] .preparando:not(.preparando-saindo)`)
  const ate = async (condicao, vezes) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return !!condicao()
  }
  let vazou = ''
  try {
    window.lousa.preparo.aoMudar((id, fase) => r.fases[id]?.push({ fase, ms: Math.round(performance.now() - inicio) }))
    const ultima = (id) => r.fases[id].at(-1)?.fase
    const acabou = (id) => ['pronto', 'aberto'].includes(ultima(id))
    r.cobriu = await ate(() => capa('a1') && capa('x1'), 80)
    await prova.foto('1-abrindo')
    await window.lousa.terminais.escrever('a1', 'rascunho-guardado')
    const fotos = new Set()
    for (let i = 0; i < 240 && !(acabou('a1') && acabou('x1')); i++) {
      for (const id of ['a1', 'x1']) {
        if (/append-system-prompt|MAOZINHA_ABRIR|developer_instructions|PS C:/.test(texto(id))) vazou = id
        // com a capa por cima, a fase nao pode ter acabado
        if (!acabou(id) && r.fases[id].length && !capa(id)) r.erros.push(`${id} sem a capa em ${ultima(id)}`)
      }
      const f = ultima('a1')
      if ((f === 'confiando' || f === 'ligando') && !fotos.has(f)) {
        fotos.add(f)
        await prova.foto(f === 'confiando' ? '2-confiando' : '3-ligando')
      }
      await espera(100)
    }
    await espera(2500)
    r.claudePronto = ultima('a1') === 'pronto' && r.fases.a1.some((x) => x.fase === 'confiando')
    r.codexPronto = ultima('x1') === 'pronto'
    r.codexPerguntou = r.fases.x1.some((x) => x.fase === 'confiando')
    r.semComandoNaTela = vazou === '' && !/append-system-prompt|MAOZINHA_ABRIR/.test(texto('a1') + texto('x1'))
    r.digitadoChegou = await ate(() => texto('a1').includes('rascunho-guardado'), 20)
    r.capaSaiu = !document.querySelector('.preparando')
    r.semPergunta = !/trust this folder|Trust and continue/i.test(texto('a1') + texto('x1'))
    r.telaCodex = texto('x1').split('\n').filter((l) => l.trim()).slice(-8)
    await prova.foto('4-pronto')
  } catch (e) {
    r.erros.push(String((e && e.stack) || e))
  }
  r.ok = r.erros.length === 0 && r.cobriu && r.claudePronto && r.codexPronto && r.semComandoNaTela && r.digitadoChegou && r.capaSaiu && r.semPergunta
  return r
})()
