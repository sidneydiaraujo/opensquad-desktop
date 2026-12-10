// estado: provedor-novo
// CG-B (D92): o provedor OpenCode, com um OpenCode FALSO (apoio/falso-opencode.mjs, no PATH da rodada) e o ambiente do app
// "sujo" de proposito (HOME, CODEX_HOME, CLAUDE_CONFIG_DIR, as quatro XDG e chaves herdados). Sem rede e sem o OpenCode de
// verdade. Prova:
// 1. Configuracoes > Contas > Nova conta oferece Claude Code, Codex e OpenCode ("Gratis, sem login"); a conta nasce pronta
//    (nada de janela de login, nada de "Entrar"), o cartao diz "Sem login · modelo gratis do OpenCode" e a conta padrao do
//    OpenCode aparece sozinha (o programa esta no PATH);
// 2. Novo quadro com a conta OpenCode: "OpenCode nesta conta"; o agente abre, o main digita `opencode`, o falso roda e enxerga
//    as QUATRO XDG apontando para as subpastas da pasta da conta, e NAO enxerga HOME, CODEX_HOME, CLAUDE_CONFIG_DIR nem
//    chave (o app herdou todos eles); o USERPROFILE e o do PC, o LOUSA_PERFIL e o da conta;
// 3. a conta padrao do OpenCode roda sem nenhuma XDG; os terminais do Claude (Principal e Pessoal) tambem nao recebem XDG;
// 4. o main recusa abrir o login da conta OpenCode; o quadro nao tem as opcoes do Claude (kanban, celular, modelo).
// Fotos: 1-nova-conta, 2-novo-quadro, 3-quadro-aberto.
;(async () => {
  const { espera } = prova
  const { nomeDaConta, pastaDaConta, ambienteSujo } = prova.dados
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const r = { erros: [], fotos: [] }
  window.addEventListener('error', (e) => r.erros.push(String(e.message)))
  const ate = async (condicao, vezes = 60) => {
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
  const foto = async (nome) => {
    await prova.foto(nome)
    r.fotos.push(nome)
  }
  const texto = (id) => [...document.querySelectorAll(`[data-quadro="${id}"] .xterm-rows > div`)].map((d) => d.textContent).join('\n')
  const semEspaco = (s) => s.replace(/\s+/g, '')
  const digitar = (el, valor) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, valor)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const clicarEm = async (x, y, clickCount = 1) => {
    await prova.eventos([{ type: 'mouseMove', x, y }, { type: 'mouseDown', x, y, button: 'left', clickCount }, { type: 'mouseUp', x, y, button: 'left', clickCount }])
    await espera(250)
  }
  const abrirNovo = async () => {
    // duplo clique (D75) num canto vazio da lousa: o primeiro ponto livre de baixo para cima
    const livre = (a, b) => document.elementFromPoint(a, b)?.classList.contains('react-flow__pane')
    let ponto = null
    for (let y = innerHeight - 40; !ponto && y > 100; y -= 40) {
      for (let x = 120; !ponto && x < innerWidth - 40; x += 40) if (livre(x, y)) ponto = { x, y }
    }
    if (!ponto) throw new Error('sem ponto livre na lousa')
    await clicarEm(ponto.x, ponto.y, 1)
    await clicarEm(ponto.x, ponto.y, 2)
    return ate(() => q('.novo-quadro'), 16)
  }
  /** "VISTO A=1|B=2|FIM" do falso vira { A: '1', B: '2' }; null se o falso ainda nao escreveu. */
  const visto = (id) => {
    const m = /VISTO(.*?)\|FIM/.exec(semEspaco(texto(id)))
    if (!m) return null
    return Object.fromEntries(m[1].split('|').filter(Boolean).map((p) => [p.slice(0, p.indexOf('=')), p.slice(p.indexOf('=') + 1)]))
  }
  const NADA = '<nada>'

  await ate(() => /PS .*>/.test(texto('t1')) && /PS .*>/.test(texto('t2')), 120)
  await espera(800)

  await passo('0 antes', async () => {
    const perfis = await window.lousa.perfis.listar()
    const padrao = perfis.find((p) => p.id === 'oc:padrao')
    r.padraoApareceSozinho = !!padrao
    r.padrao = padrao ? { provedor: padrao.provedor, ehPadrao: padrao.ehPadrao, nome: padrao.nome, conta: padrao.conta } : null
    r.semContaExtraAinda = !perfis.some((p) => p.id === 'oc:prova-oc')
  })

  await passo('1 nova conta', async () => {
    q('.topo-engrenagem').click()
    await ate(() => q('.config-janela'), 40)
    todos('.config-item').find((b) => b.textContent.includes('Contas'))?.click()
    await ate(() => q('.config-nova-conta'), 40)
    q('.config-nova-conta').click()
    r.janelaAbriu = await ate(() => q('.nova-conta-janela'), 20)
    r.opcoes = todos('.nova-conta-cartao').map((b) => `${b.querySelector('strong')?.textContent}|${b.querySelector('small')?.textContent}`)
    todos('.nova-conta-cartao').find((b) => b.textContent.includes('OpenCode'))?.click()
    await espera(200)
    r.opencodeMarcado = todos('.nova-conta-cartao').find((b) => b.textContent.includes('OpenCode'))?.getAttribute('aria-checked') === 'true'
    digitar(q('#nova-conta-nome'), nomeDaConta)
    await espera(250)
    r.pastaMostrada = q('.nova-conta-pasta')?.textContent ?? null
    r.ajudas = todos('.nova-conta-ajuda').map((p) => p.textContent)
    await foto('1-nova-conta')
    q('.nova-conta-janela .botao-principal').click()
    r.cartaoNasceu = await ate(() => q('.config-conta[data-conta="oc:prova-oc"]'), 40)
    const cartao = q('.config-conta[data-conta="oc:prova-oc"]')
    r.cartao = {
      selo: cartao?.querySelector('.config-selo-provedor')?.textContent ?? null,
      linha: cartao?.querySelector('.config-conta-nome small')?.textContent ?? null,
      botoes: [...(cartao?.querySelectorAll('button') ?? [])].map((b) => b.textContent),
      erro: cartao?.querySelector('.erro')?.textContent ?? null,
      pasta: [...(cartao?.querySelectorAll('dl dd') ?? [])][0]?.textContent ?? null,
      uso: [...(cartao?.querySelectorAll('dl dd') ?? [])][1]?.textContent ?? null,
    }
    const padrao = q('.config-conta[data-conta="oc:padrao"]')
    r.cartaoPadrao = padrao ? { selo: padrao.querySelector('.config-selo-provedor')?.textContent, linha: padrao.querySelector('.config-conta-nome small')?.textContent } : null
    r.janelaDeLogin = !!q('.janela-fundo[aria-label^="Entrar na conta"]')
    document.querySelector('.config-fechar')?.click()
    await espera(400)
  })

  let conta = null
  await passo('2 conta criada', async () => {
    const perfis = await window.lousa.perfis.listar()
    conta = perfis.find((p) => p.id === 'oc:prova-oc') ?? null
    r.conta = conta && { provedor: conta.provedor, ehPadrao: conta.ehPadrao, nome: conta.nome, configDir: conta.configDir, status: conta.conta }
    r.pastaIgual = conta?.configDir === pastaDaConta
    r.lista = perfis.map((p) => p.id)
  })

  /** Novo quadro com a conta `perfilId`: devolve o id do quadro que nasceu. */
  const abrirAgenteDa = async (perfilId, nomeDaFoto) => {
    const antes = new Set(todos('[data-quadro]').map((e) => e.getAttribute('data-quadro')))
    if (!(await abrirNovo())) throw new Error('o Novo quadro nao abriu')
    q(`.novo-quadro [data-conta="${perfilId}"]`).click()
    await espera(300)
    todos('.novo-quadro .pasta-escolha').find((b) => b.textContent.includes('pasta-demo'))?.click()
    await espera(300)
    const ia = todos('.novo-tipo').map((b) => b.textContent)
    const cartao = q(`.novo-quadro [data-conta="${perfilId}"]`)
    const dados = { ia, cartao: cartao?.textContent ?? null, marcado: cartao?.getAttribute('aria-checked') }
    if (nomeDaFoto) await foto(nomeDaFoto)
    q('.novo-botoes .botao-principal').click()
    await ate(() => todos('[data-quadro]').some((e) => !antes.has(e.getAttribute('data-quadro'))), 60)
    const id = todos('[data-quadro]').map((e) => e.getAttribute('data-quadro')).find((x) => !antes.has(x))
    // o quadro novo nasce abaixo dos outros, fora da vista: o ⤢ (D38) leva a lousa ate ele, e so ali o terminal desenha
    await ate(() => q(`[data-quadro="${id}"] .botao-acao-ampliar`), 20)
    q(`[data-quadro="${id}"] .botao-acao-ampliar`).click()
    await espera(800)
    return { id, ...dados }
  }
  const desampliar = async (id) => {
    q(`[data-quadro="${id}"] .botao-acao-ampliar`)?.click()
    await espera(800)
  }

  let extra = null
  await passo('3 agente na conta OpenCode extra', async () => {
    extra = await abrirAgenteDa('oc:prova-oc', '2-novo-quadro')
    r.novoQuadro = { ia: extra.ia, cartao: extra.cartao, marcado: extra.marcado }
    r.extraVisto = await ate(() => visto(extra.id), 80)
    await espera(500)
    r.extra = visto(extra.id)
    const estado = await window.lousa.lousa.carregar()
    const quadro = estado.quadros.find((x) => x.id === extra.id)
    r.quadroSalvo = quadro && { tipo: quadro.tipo, perfilId: quadro.perfilId, titulo: quadro.titulo, sessaoId: quadro.sessaoId ?? null, modelo: quadro.modelo ?? null, esforco: quadro.esforco ?? null }
    const no = q(`[data-quadro="${extra.id}"]`)?.closest('.react-flow__node')
    const texto_ = (no?.textContent ?? '').toLowerCase()
    r.semExtrasDoClaude = !/kanban|celular|opus|sonnet|esforço/.test(texto_)
    r.semAvisoDeProgramaAusente = !/not recognized|não é reconhecido|nao e reconhecido/i.test(texto(extra.id))
    await foto('3-quadro-aberto')
    await desampliar(extra.id)
  })

  await passo('4 agente na conta padrao do OpenCode', async () => {
    const padrao = await abrirAgenteDa('oc:padrao')
    r.padraoVisto = await ate(() => visto(padrao.id), 80)
    r.padraoAgente = visto(padrao.id)
  })

  await passo('5 terminais do Claude nao recebem XDG', async () => {
    const comando = "cls; Write-Output ('XD' + 'G=' + $env:XDG_CONFIG_HOME + '|' + $env:XDG_DATA_HOME + '|' + $env:XDG_CACHE_HOME + '|' + $env:XDG_STATE_HOME + '|FIM')\r"
    // "XDG=||||FIM": as quatro variaveis vazias entre barras; o FIM so marca onde a linha acaba
    const linha = (id) => /XDG=(.*?)FIM/.exec(semEspaco(texto(id)))?.[0].replace('FIM', '') ?? null
    await window.lousa.terminais.escrever('t1', comando)
    await window.lousa.terminais.escrever('t2', comando)
    await ate(() => linha('t1') && linha('t2'), 40)
    r.claudePrincipal = linha('t1')
    r.claudePessoal = linha('t2')
  })

  await passo('6 o main recusa o login do OpenCode', async () => {
    try {
      await window.lousa.terminais.abrir({ tipo: 'login', perfilId: 'oc:prova-oc' }, 80, 24)
      r.loginRecusado = false
    } catch (e) {
      r.loginRecusado = /não tem login/.test(String(e && e.message))
    }
  })

  for (const id of [extra?.id].filter(Boolean)) await window.lousa.terminais.escrever(id, 'q')

  // ---- o que tem que ser verdade ----
  const sub = (nome) => `${pastaDaConta}\\${nome}`
  const confere = {
    tresOpcoes: r.opcoes?.length === 3 && /OpenCode\|Grátis, sem login/.test(r.opcoes[2] ?? ''),
    pastaPrevia: r.pastaMostrada === '~\\.opencode-prova-oc',
    contaCriada: r.conta?.provedor === 'opencode' && r.conta?.ehPadrao === false && r.pastaIgual === true,
    contaNasceuPronta: r.conta?.status?.logado === true && r.conta?.status?.erro === null,
    semLogin: r.janelaDeLogin === false && !(r.cartao?.botoes ?? []).some((b) => /Entrar|Trocar login/.test(b)),
    cartaoDiz: r.cartao?.selo === 'OpenCode' && r.cartao?.linha === 'Sem login · modelo grátis do OpenCode' && r.cartao?.erro === null,
    padraoSozinho: r.padraoApareceSozinho === true && r.padrao?.ehPadrao === true && r.padrao?.conta?.logado === true && r.cartaoPadrao?.linha === 'Sem login · modelo grátis do OpenCode',
    iaDoNovoQuadro: (r.novoQuadro?.ia ?? []).some((t) => /OpenCode nesta conta/.test(t)) && /sem login/.test(r.novoQuadro?.cartao ?? ''),
    quadroSalvo: r.quadroSalvo?.tipo === 'agente' && r.quadroSalvo?.perfilId === 'oc:prova-oc' && r.quadroSalvo?.titulo === 'OpenCode 1' && r.quadroSalvo?.sessaoId === null && r.quadroSalvo?.modelo === null,
    falsoRodou: r.extraVisto === true && r.semAvisoDeProgramaAusente === true,
    xdgDaConta:
      r.extra?.XDG_CONFIG_HOME === sub('config') && r.extra?.XDG_DATA_HOME === sub('data') && r.extra?.XDG_CACHE_HOME === sub('cache') && r.extra?.XDG_STATE_HOME === sub('state'),
    semOutrasVariaveis: ['HOME', 'CLAUDE_CONFIG_DIR', 'CODEX_HOME', 'OPENAI_API_KEY', 'OPENCODE_API_KEY'].every((v) => r.extra?.[v] === NADA),
    perfilCerto: r.extra?.LOUSA_PERFIL === 'oc:prova-oc' && !!r.extra?.USERPROFILE && r.extra.USERPROFILE !== NADA && !/prova-casa-falsa/.test(r.extra.USERPROFILE),
    padraoSemXdg: ['XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_CACHE_HOME', 'XDG_STATE_HOME', 'HOME', 'CLAUDE_CONFIG_DIR', 'CODEX_HOME'].every((v) => r.padraoAgente?.[v] === NADA) && r.padraoAgente?.LOUSA_PERFIL === 'oc:padrao',
    claudeSemXdg: r.claudePrincipal === 'XDG=||||' && r.claudePessoal === 'XDG=||||',
    semExtrasDoClaude: r.semExtrasDoClaude === true,
    loginRecusado: r.loginRecusado === true,
    ambienteEstavaSujo: !!ambienteSujo?.XDG_STATE_HOME && !!ambienteSujo?.HOME,
    semErros: r.erros.length === 0,
  }
  r.confere = confere
  r.ok = Object.values(confere).every(Boolean)
  return r
})()
