// estado: agente
// F6, T42.7, COM CLAUDE DE VERDADE (conta Pessoal; manda UMA mensagem e deixa o agente desenhar).
// Mede como um Claude de verdade usa as ferramentas da lousa: um frame vazio "Onboarding" ligado ao a1 e o
// pedido do plano, "monte um fluxo de onboarding de um app de tarefas", sem dizer como.
// Conta: blocos criados, frames criados, blocos fora de um frame do agente, pares que se sobrepoem, chamadas
// de criar e de atualizar (pelos blocos:mudou), mencoes a ler_blocos no terminal e se ficou perto do frame
// do usuario. Nao e aprovado/reprovado: "ok" so diz que o agente desenhou alguma coisa; o resto vai ao diario.
// Fotos: 1-pedido, 2-desenhado.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const r = { erros: [] }
  const lousa = window.lousa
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
  // o contador do Claude trabalhando ("✻ Pondering… (8s · ↓ 293 tokens)")
  const trabalhando = () => /\(\d+[smh][\s·)\d]/.test(texto('a1'))
  let fluxo = ''
  const desliga = lousa.terminais.aoDados((id, d) => {
    if (id === 'a1') fluxo = (fluxo + d).slice(-400000)
  })
  const mudancas = []
  const pararMudar = lousa.blocos.aoMudar((ops) => mudancas.push(ops))

  await passo('abrir e preparar', async () => {
    await ate(() => q('[data-quadro="a1"] .xterm-rows'), 200)
    if (await ate(() => /trust/i.test(texto('a1')), 120)) {
      await lousa.terminais.escrever('a1', '\x1b[B')
      await ate(() => /❯\s*(\d\.\s*)?Yes/.test(texto('a1')), 20)
      await lousa.terminais.escrever('a1', '\r')
    }
    await ate(() => /❯/.test(texto('a1')) && /\? for shortcuts|bypass|accept edits|auto mode|plan mode|esc/i.test(texto('a1')), 160)
    await lousa.blocos.aplicar([
      {
        op: 'criar',
        bloco: { id: 'f_user', tipo: 'frame', titulo: 'Onboarding', cor: 'cinza', caixa: { x: 40, y: 80, largura: 900, altura: 600 }, z: 0, rev: 0, origem: { de: 'usuario' } },
      },
    ])
    await lousa.blocos.aplicar([
      {
        op: 'ligar',
        conector: { id: 'c_f', de: { tipo: 'bloco', id: 'f_user' }, para: { tipo: 'quadro', id: 'a1' }, cor: 'cinza', estilo: 'curvo', traco: 'tracejado', setas: 'fim', origem: { de: 'usuario' } },
      },
    ])
    await espera(1000)
  })

  const inicio = Date.now()
  await passo('pedir', async () => {
    const pedido = 'monte um fluxo de onboarding de um app de tarefas'
    // a caixa do Claude pode engolir o que chega antes de ficar pronta: digita de novo ate o texto aparecer
    for (let i = 0; i < 5 && !texto('a1').includes('app de tarefas'); i++) {
      await lousa.terminais.escrever('a1', pedido)
      await ate(() => texto('a1').includes('app de tarefas'), 8)
    }
    for (let i = 0; i < 4 && !r.comecou; i++) {
      await espera(500)
      await lousa.terminais.escrever('a1', '\r')
      r.comecou = await ate(trabalhando, 20)
    }
    await prova.foto('1-pedido')
  })

  await passo('esperar o fim', async () => {
    // terminou: 6 s seguidos sem o contador, ate 8 minutos
    let parado = 0
    for (let i = 0; i < 8 * 60 * 4 && parado < 24; i++) {
      await espera(250)
      parado = trabalhando() ? 0 : parado + 1
      // permissao inesperada: anota e para (nao responde por ele)
      if (/Do you want to proceed|Allow this|permission/i.test(texto('a1')) && !r.pediuPermissao) r.pediuPermissao = texto('a1').slice(-600)
    }
    r.segundos = Math.round((Date.now() - inicio) / 1000)
    r.terminou = parado >= 24
  })

  await passo('medir', async () => {
    const { doc } = await lousa.blocos.listar()
    const doAgente = doc.blocos.filter((b) => b.origem.de === 'agente' && b.origem.quadroId === 'a1')
    const frames = doAgente.filter((b) => b.tipo === 'frame')
    const outros = doAgente.filter((b) => b.tipo !== 'frame')
    const dentro = (b, f) =>
      b.caixa.x >= f.caixa.x && b.caixa.y >= f.caixa.y && b.caixa.x + b.caixa.largura <= f.caixa.x + f.caixa.largura && b.caixa.y + b.caixa.altura <= f.caixa.y + f.caixa.altura
    const cruza = (a, b) =>
      a.caixa.x < b.caixa.x + b.caixa.largura && b.caixa.x < a.caixa.x + a.caixa.largura && a.caixa.y < b.caixa.y + b.caixa.altura && b.caixa.y < a.caixa.y + a.caixa.altura
    r.blocos = doAgente.length
    r.frames = frames.map((f) => ({ titulo: f.titulo, caixa: f.caixa }))
    r.tipos = outros.reduce((m, b) => ({ ...m, [b.tipo + (b.forma ? `:${b.forma}` : '')]: (m[b.tipo + (b.forma ? `:${b.forma}` : '')] ?? 0) + 1 }), {})
    const fUser = doc.blocos.find((x) => x.id === 'f_user')
    // o frame vazio que o usuario ligou tambem vale como frame do agente (D81, 06/12)
    r.foraDeFrame = outros.filter((b) => ![...frames, fUser].some((f) => dentro(b, f))).map((b) => b.id)
    r.frameDoUsuarioCresceu = fUser.caixa
    const pares = []
    for (let i = 0; i < outros.length; i++) for (let j = i + 1; j < outros.length; j++) if (cruza(outros[i], outros[j])) pares.push([outros[i].texto ?? outros[i].id, outros[j].texto ?? outros[j].id])
    r.sobrepostos = pares
    r.dentroDoFrameDoUsuario = outros.filter((b) => dentro(b, doc.blocos.find((x) => x.id === 'f_user'))).length
    r.frameCruzaODoUsuario = frames.some((f) => cruza(f, doc.blocos.find((x) => x.id === 'f_user')))
    r.conectores = doc.conectores.filter((k) => k.origem.de === 'agente').length
    r.rotulos = doc.conectores.filter((k) => k.origem.de === 'agente' && k.rotulo).map((k) => k.rotulo)
    const opsAgente = mudancas.map((ops) => ops.filter((o) => (o.op === 'criar' && o.bloco.origem.de === 'agente') || o.op === 'atualizar' || o.op === 'mover'))
    r.chamadasCriar = new Set(doAgente.map((b) => b.origem.lote)).size
    r.mudancasAtualizar = opsAgente.filter((ops) => ops.some((o) => o.op === 'atualizar' || o.op === 'mover')).length
    r.textos = outros.map((b) => b.texto ?? b.titulo).filter(Boolean)
    const limpo = fluxo.replace(new RegExp(String.fromCharCode(27) + '\\[[0-9;?]*[A-Za-z]', 'g'), '')
    r.mencoes = {
      ler: (limpo.match(/ler_blocos/g) ?? []).length,
      criar: (limpo.match(/criar_blocos/g) ?? []).length,
      atualizar: (limpo.match(/atualizar_blocos/g) ?? []).length,
    }
    r.fimDoTerminal = texto('a1').slice(-1500)
    q('.react-flow__controls-fitview')?.click()
    await espera(1000)
    await prova.foto('2-desenhado')
  })

  pararMudar()
  desliga()
  await lousa.terminais.escrever('a1', '\x03')
  await espera(500)
  await lousa.terminais.escrever('a1', '\x03')
  r.ok = r.erros.length === 0 && !!r.comecou && r.blocos > 0
  return r
})()
