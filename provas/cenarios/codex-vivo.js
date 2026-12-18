// estado: codex
// T48.4 (D101), COM CODEX DE VERDADE (conta "Codex pessoal"; UMA mensagem curta ao modelo). O quadro x1 abre o Codex
// com a regra e as ferramentas do Mãozinha; a vigia acha o arquivo da conversa dele. Confere: o estado passa por
// trabalhando e termina em terminou, o painel traz modelo e limites, o uso da conta chega ao topo e a conversa
// fica guardada no quadro (para o codex resume). Depois (T48.7, D102), sem digitar nada: troca o modelo pelo main, o
// quadro reabre com `codex resume <id> -m <modelo>` e a tela mostra o modelo novo.
// Trava (prova de 15/12: o Enter levou a outra conversa da conta): so um Enter, e so com a pasta da prova e o texto
// na caixa de mensagem; se a tela mostrar outra pasta, para sem tecla nenhuma. Fotos: 1-aberto, 2-trabalhando,
// 3-fim, 4-reaberto. Por fim (T48.8), o anel compacta pelo /compact do proprio Codex: o fim desse turno vira parado,
// sem alarme de terminou. Foto 5-compactado.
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
    // as telas antes da conversa (prova de 16/12): a pergunta da pasta ("1. Trust and continue / 2. Back to Agent
    // Command Center") e, se vier, o aviso de versao (o comando ja desliga: se vier, para). Responde a pasta so com
    // o numero da opcao certa, nunca Enter nem Esc as cegas. A lista de conversas da conta (Command Center) e o perigo: la o Enter
    // abre outra conversa. Se ela aparecer, a prova para sem tecla nenhuma.
    const tela = () => texto('x1')
    const aviso = () => /Update now/i.test(tela()) && /Skip until next version/i.test(tela())
    const confianca = () => /Trust and continue/i.test(tela()) && /Back to Agent Command Center/i.test(tela())
    const lista = () => /Agent command center\s+Group/i.test(tela()) || /enter open · n new/i.test(tela())
    const caixa = () => /OpenAI Codex \(v[\d.]+\)/.test(tela()) && /Ask Codex to do anything|\? for shortcuts|context left|default ·/i.test(tela())
    const pronto = () => caixa() && !aviso() && !confianca() && !lista()
    // prova de 18/12: a caixa aparece e so depois vem a pergunta da pasta. Pronto = caixa firme por 3 s com o arquivo
    // da conversa ja achado (o painel chegou, como no app), ou por 10 s sem ele
    let firme = 0
    const basta = () => (paineis.length > 0 ? 3 : 10)
    for (let i = 0; i < 240 && firme < basta(); i++) {
      await espera(1000)
      if (lista()) throw new Error('o Codex mostrou a lista de conversas da conta; nenhuma tecla dada')
      if (confianca()) {
        // o numero so marca a opcao; o Enter confirma, e so com a seta na opcao 1 (a 2 leva a lista de conversas)
        if ((r.confiou ?? 0) >= 2) throw new Error('a pergunta da pasta nao saiu; parou')
        await espera(2500)
        if (!/›\s*1\. Trust and continue/.test(tela())) await window.lousa.terminais.escrever('x1', '1')
        await espera(800)
        if (!/›\s*1\. Trust and continue/.test(tela())) throw new Error('a opcao 1 nao ficou marcada; nenhum Enter')
        await window.lousa.terminais.escrever('x1', '\r')
        r.confiou = (r.confiou ?? 0) + 1
        // a tela demora a redesenhar: espera a pergunta sumir antes de olhar de novo
        await ate(() => !confianca(), 40)
        firme = 0
      } else if (aviso()) {
        // o comando desliga o aviso; se ainda vier, a ordem das opcoes nao e conhecida: para sem tecla
        throw new Error('o Codex mostrou o aviso de versao; nenhuma tecla dada')
      } else firme = pronto() ? firme + 1 : 0
    }
    r.abriu = true
    r.pronto = firme >= basta()
    r.telaAberta = tela().split('\n').filter((l) => l.trim()).slice(-14)
    if (!r.pronto) throw new Error('o Codex nao chegou a caixa de mensagem')
    await prova.foto('1-aberto')
  })

  await passo('mensagem', async () => {
    // qualquer erro antes (menu na tela, Codex fora do ar): nao digita nada
    if (!r.pronto || r.erros.length > 0) return
    // o Codex ainda sobe o servidor do Mãozinha logo depois de abrir: espera antes de digitar
    await espera(4000)
    const MENSAGEM = 'Responda apenas com a palavra ok, sem usar ferramentas.'
    // prova de 18/12: a lista de conversas ("Agent command center") abriu sozinha depois da caixa; nao digita nela
    r.telaAntesDeDigitar = texto('x1').split('\n').filter((l) => l.trim()).slice(-6)
    if (/Agent command center/i.test(texto('x1')) || !/Ask Codex|\? for shortcuts/.test(texto('x1'))) {
      throw new Error('a caixa do Codex nao esta na tela antes de digitar; nenhuma tecla dada')
    }
    await window.lousa.terminais.escrever('x1', MENSAGEM)
    await espera(1500)
    r.antesDoEnter = texto('x1').split('\n').filter((l) => l.trim()).slice(-14)
    const naPasta = /pasta-demo/i.test(texto('x1'))
    const naCaixa = texto('x1').includes('Responda apenas com a palavra ok')
    if (!naPasta || !naCaixa || /redacao/i.test(texto('x1'))) {
      throw new Error(`tela fora do esperado antes do Enter (pasta: ${naPasta}, caixa: ${naCaixa}); nenhuma tecla dada`)
    }
    // UM Enter so: um segundo, se a tela tivesse ido para outra conversa, mandaria a mensagem para la
    await window.lousa.terminais.escrever('x1', '\r')
    r.enters = 1
    r.trabalhou = await ate(() => r.estados.includes('trabalhando'), 80)
    r.depoisDoEnter = texto('x1').split('\n').filter((l) => l.trim()).slice(-14)
    await prova.foto('2-trabalhando')
    r.terminou = await ate(() => r.estados.at(-1) === 'terminou', 480)
    await espera(1500)
    await prova.foto('3-fim')
  })

  await passo('trocar modelo', async () => {
    if (!r.terminou || r.erros.length > 0) return
    const conversa = await window.lousa.lousa.carregar().then((e) => e.quadros.find((q) => q.id === 'x1')?.sessaoId).catch(() => null)
    r.conversa = conversa ?? null
    r.quandoTroca = await window.lousa.agentes.ajustar('x1', { modeloCodex: 'gpt-6.2-sol', esforcoCodex: 'low' })
    // o main fecha e a tela abre de novo; o Codex retomado mostra o modelo no cabecalho
    // o comando digitado tambem tem "gpt-6.2-sol": so vale o rodape do Codex ("GPT-6.2-Sol low · <pasta>") e a
    // resposta antiga ("ok") de volta na tela, sinal de que e a mesma conversa
    const rodape = () => /GPT-6\.2-Sol\s+\w+\s+·/i.test(texto('x1'))
    const mesmaConversa = () => /Responda apenas com a palavra ok/.test(texto('x1')) && !/Resuming session/.test(texto('x1'))
    r.reabriu = await ate(() => rodape() && mesmaConversa(), 400)
    r.rodapeNovo = rodape()
    r.mesmaConversa = mesmaConversa()
    await espera(1500)
    await prova.foto('4-reaberto')
    r.telaReaberta = texto('x1').split('\n').filter((l) => l.trim()).slice(0, 14)
  })

  await passo('compactar', async () => {
    if (!r.reabriu || r.erros.length > 0) return
    await espera(3000)
    const antes = r.estados.length
    await window.lousa.agentes.compactar('x1')
    r.compactarDigitou = true
    const depois = () => r.estados.slice(antes)
    r.compactou = await ate(() => depois().includes('trabalhando') && depois().at(-1) === 'parado', 480)
    r.estadosDoCompact = depois()
    await espera(1500)
    await prova.foto('5-compactado')
    r.telaCompactada = texto('x1').split('\n').filter((l) => l.trim()).slice(-10)
  })

  r.painel = paineis.at(-1) ?? null
  r.comModelo = !!r.painel?.modelo
  r.comLimites = !!r.painel?.limites?.cincoHoras
  r.uso = usos.find((u) => u.perfilId === 'cx:codex-pessoal') ?? null
  r.tela = texto('x1').split('\n').filter((l) => l.trim()).slice(-12)
  r.ok = r.erros.length === 0 && r.trabalhou && r.terminou && r.comModelo && r.comLimites && !!r.uso && r.quandoTroca === 'agora' && r.reabriu &&
    r.compactou && !r.estadosDoCompact.includes('terminou')
  return r
})()
