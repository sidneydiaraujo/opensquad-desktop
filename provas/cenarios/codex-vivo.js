// estado: codex
// T48.4 (D101), COM CODEX DE VERDADE (conta "Codex pessoal"; UMA mensagem curta ao modelo). O quadro x1 abre o Codex
// com a regra e as ferramentas do Mãozinha; a vigia acha o arquivo da conversa dele. Confere: o estado passa por
// trabalhando e termina em terminou, o painel traz modelo e limites, o uso da conta chega ao topo e a conversa
// fica guardada no quadro (para o codex resume). Fotos: 1-aberto, 2-trabalhando, 3-fim.
;(async () => {
  const { espera } = prova
  const r = { erros: [], estados: [] }
  const texto = (id) =>
    [...document.querySelectorAll(`[data-quadro="${id}"] .xterm-rows > div`)].map((d) => d.textContent).join('\n')
  const ate = async (condicao, vezes) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return !!condicao()
  }
  const passo = async (nome, corpo) => {
    try {
      await corpo()
    } catch (e) {
      r.erros.push(`${nome}: ${String((e && e.stack) || e)}`)
    }
  }
  const paineis = []
  const usos = []
  window.lousa.terminais.aoEstado((id, aviso) => id === 'x1' && r.estados.push(aviso.estado))
  window.lousa.agentes.aoPainel((id, painel) => id === 'x1' && paineis.push(painel))
  window.lousa.perfis.aoUso((uso) => usos.push(uso))

  await passo('abrir', async () => {
    // as telas antes da conversa. O aviso de versao nova o comando ja desliga; se vier, so o Esc (o Enter instalaria
    // pelo npm). A caixa do aviso fica na conversa depois: so conta enquanto as opcoes estao na tela. Um Esc a mais
    // leva ao Command Center do Codex, onde o Enter abre outra conversa da conta: nunca repetir as cegas.
    const aviso = () => /Update now/i.test(texto('x1')) && /Skip until next version/i.test(texto('x1'))
    const confianca = () => /Trust and continue/i.test(texto('x1'))
    const pronto = () => /\? for shortcuts|context left|Ctrl\+J|gpt-/i.test(texto('x1')) && !aviso() && !confianca()
    r.abriu = await ate(() => aviso() || confianca() || pronto(), 200)
    // a tecla logo que o menu aparece se perde (o Codex ainda nao le o teclado): espera e confere se sumiu
    for (let i = 0; i < 3 && (aviso() || confianca()); i++) {
      await espera(2500)
      if (aviso()) {
        r.pulouAviso = true
        await window.lousa.terminais.escrever('x1', '\x1b')
      } else if (confianca()) {
        r.confiou = true
        await window.lousa.terminais.escrever('x1', '\r')
      }
      await ate(() => !aviso() && !confianca(), 20)
    }
    r.pronto = await ate(pronto, 120)
    // com menu na tela, letra mexe na selecao e o Enter escolhe outra opcao (Command Center): nao digita nada
    if (!r.pronto || aviso() || confianca()) throw new Error('o Codex nao chegou a caixa de mensagem')
    await prova.foto('1-aberto')
  })

  await passo('mensagem', async () => {
    // qualquer erro antes (menu na tela, Codex fora do ar): nao digita nada
    if (!r.pronto || r.erros.length > 0) return
    // o Codex ainda sobe o servidor do Mãozinha logo depois de abrir: espera antes de digitar
    await espera(4000)
    await window.lousa.terminais.escrever('x1', 'Responda apenas com a palavra ok, sem usar ferramentas.')
    await espera(1000)
    // o Enter logo depois de abrir as vezes nao pega: repete ate o estado chegar (no maximo 2)
    for (let i = 0; i < 2 && !r.trabalhou; i++) {
      await window.lousa.terminais.escrever('x1', '\r')
      r.trabalhou = await ate(() => r.estados.includes('trabalhando'), 60)
      r.enters = i + 1
    }
    await prova.foto('2-trabalhando')
    r.terminou = await ate(() => r.estados.at(-1) === 'terminou', 480)
    await espera(1500)
    await prova.foto('3-fim')
  })

  r.painel = paineis.at(-1) ?? null
  r.comModelo = !!r.painel?.modelo
  r.comLimites = !!r.painel?.limites?.cincoHoras
  r.uso = usos.find((u) => u.perfilId === 'cx:codex-pessoal') ?? null
  r.tela = texto('x1').split('\n').filter((l) => l.trim()).slice(-12)
  r.ok = r.erros.length === 0 && r.trabalhou && r.terminou && r.comModelo && r.comLimites && !!r.uso
  return r
})()
