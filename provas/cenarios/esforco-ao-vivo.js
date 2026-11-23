// estado: contrato
// D70, COM CLAUDE DE VERDADE (conta Pessoal; manda UMA mensagem curta ao modelo). O agente a1 abre com
// o esforco do quadro (sem escolha: o padrao da conta) e recebe um pedido que leva alguns segundos;
// trabalhando, a prova troca o esforco pelo mesmo canal do botao do cabecalho (agentes:ajustar).
// Confere: a resposta e "aoVivo" (sem reabrir), o terminal mostra "(this session only)", o painel
// passa a contar o nivel novo, o agente segue trabalhando (nao foi interrompido nem reaberto), o
// rascunho da caixa volta e o settings.json da conta (t1, mesma conta) nao muda.
// Fotos: 1-trabalhando, 2-trocado, 3-fim.
;(async () => {
  const { espera } = prova
  const r = { erros: [] }
  const texto = (id) =>
    [...document.querySelectorAll(`[data-quadro="${id}"] .xterm-rows > div`)].map((d) => d.textContent).join('\n')
  const semEspaco = (id) => texto(id).replace(/\s+/g, '')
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
  window.lousa.agentes.aoPainel((quadroId, painel) => quadroId === 'a1' && paineis.push(painel))
  const ultimoNivel = () => paineis.at(-1)?.esforco ?? null
  // o contador do Claude trabalhando ("✻ Reticulating… (8s · ↓ 293 tokens)"); com rascunho na caixa o "esc to interrupt" some
  const trabalhando = () => /\(\d+s[\s·)]/.test(texto('a1'))
  const hashDaConta = async (marca) => {
    await window.lousa.terminais.escrever(
      't1',
      `cls; ('${marca.slice(0, 2)}' + '${marca.slice(2)}=') + (Get-FileHash (Join-Path $env:CLAUDE_CONFIG_DIR 'settings.json')).Hash\r`,
    )
    await ate(() => new RegExp(`${marca}=[0-9A-F]{64}`).test(texto('t1')), 40)
    return (texto('t1').match(new RegExp(`${marca}=([0-9A-F]{64})`)) ?? [])[1] ?? null
  }

  await passo('abrir', async () => {
    await ate(() => document.querySelector('[data-quadro="a1"] .xterm-rows') && /PS .*>/.test(texto('t1')), 200)
    if (await ate(() => /trust/i.test(texto('a1')), 120)) {
      await window.lousa.terminais.escrever('a1', '\x1b[B')
      await ate(() => /❯\s*(\d\.\s*)?Yes/.test(texto('a1')), 20)
      await window.lousa.terminais.escrever('a1', '\r')
    }
    r.pronto = await ate(() => ultimoNivel() !== null, 160)
    r.nivelAntes = ultimoNivel()
    r.hashAntes = await hashDaConta('HASHA')
  })

  await passo('trocar trabalhando', async () => {
    // um alvo diferente do nivel de agora
    r.alvo = r.nivelAntes === 'high' ? 'low' : 'high'
    await window.lousa.terminais.escrever('a1', 'escreva os numeros de 1 a 400 por extenso, um por linha, sem mais nada')
    // o Enter logo depois de abrir as vezes nao pega: repete ate o contador aparecer
    for (let i = 0; i < 4 && !r.trabalhando; i++) {
      await espera(400)
      await window.lousa.terminais.escrever('a1', '\r')
      r.trabalhando = await ate(trabalhando, 20)
    }
    await espera(1500)
    await window.lousa.terminais.escrever('a1', 'rascunho-da-prova')
    await espera(400)
    await prova.foto('1-trabalhando')
    r.resposta = await window.lousa.agentes.ajustar('a1', { esforco: r.alvo })
    r.soNestaSessao = await ate(() => semEspaco('a1').includes('(thissessiononly)'), 20)
    // logo depois da troca: o contador continua (nao interrompeu nem reabriu)
    await espera(1000)
    r.seguiuTrabalhando = trabalhando()
    r.amostra = texto('a1')
      .split('\n')
      .filter((l) => /\d+s/.test(l))
      .map((l) => JSON.stringify(l.trim()))
    r.painelNovo = await ate(() => ultimoNivel() === r.alvo, 80)
    await prova.foto('2-trocado')
  })

  await passo('fim', async () => {
    r.terminou = await ate(() => /quatrocentos/i.test(texto('a1')) || !trabalhando(), 480)
    r.rascunhoVoltou = await ate(() => texto('a1').includes('rascunho-da-prova'), 40)
    r.naoReabriu = !/--resume/.test(texto('a1').replace(/\n/g, ''))
    await prova.foto('3-fim')
    await window.lousa.terminais.escrever('a1', '\x03')
    await espera(500)
    await window.lousa.terminais.escrever('a1', '\x03')
    await espera(2000)
    r.hashDepois = await hashDaConta('HASHD')
    r.contaIgual = r.hashAntes !== null && r.hashAntes === r.hashDepois
  })

  r.ok =
    r.erros.length === 0 &&
    r.pronto &&
    r.trabalhando &&
    r.resposta === 'aoVivo' &&
    r.soNestaSessao &&
    r.painelNovo &&
    r.seguiuTrabalhando &&
    r.rascunhoVoltou &&
    r.naoReabriu &&
    r.contaIgual
  return r
})()
