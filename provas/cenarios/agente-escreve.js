// estado: agente-escreve
// F6, T42.6 (o agente escreve na lousa). Rodar com a opcao sem-claude (`rodar.mjs agente-escreve sem-claude`):
// o PowerShell do a1 faz o papel do Claude e chama as ferramentas no servidor do Mãozinha, com a url e a chave
// do <dados>\agentes\a1.mcp.json, como na prova pedir-colegas. O pedido vai em base64 (sem briga de aspas) e a
// resposta volta em base64 entre marcas.
// 0. blocos do usuario: b_user ligado ao a1, o frame b_fr ligado ao a1 (com b_dentro), b_outro ligado ao a2
//    (outra conta); o settings do a1 libera as 3 ferramentas novas;
// 1. ler_blocos traz b_user, b_fr e b_dentro, e nao traz b_outro;
// 2. atualizar_blocos no b_user e recusado e nada muda;
// 3. criar_blocos cria um frame com 4 blocos e 3 conectores (mais o "criou" do quadro ao frame); a tela mostra os blocos e o aviso
//    "Claude 1 criou 5 blocos" (o frame conta); atualizar_blocos num bloco do proprio agente passa;
// 4. "Desfazer" tira o lote inteiro (blocos e conectores) e o aviso some; Ctrl+Z traz de volta sem avisar de novo.
// Fotos: 1-criado, 2-desfeito.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const r = { erros: [] }
  const lousa = window.lousa
  const ate = async (condicao, vezes = 40) => {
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
  let saida = ''
  const desliga = lousa.terminais.aoDados((id, d) => {
    if (id === 'a1') saida = (saida + d).slice(-40000)
  })
  const CSI = new RegExp(String.fromCharCode(27) + '\\[[0-9;?]*[A-Za-z]', 'g')
  const OSC = new RegExp(String.fromCharCode(27) + '\\][^\\x07]*\\x07', 'g')
  const limpo = () => saida.replace(OSC, '').replace(CSI, '').replace(/\r?\n/g, '')
  const escrever = (t) => lousa.terminais.escrever('a1', t)
  const agentes = String(prova.dados.pastaDemo).replace(/\\/g, '/') + '/../dados/agentes'
  const b64 = (texto) => btoa(String.fromCharCode(...new TextEncoder().encode(texto)))
  const deB64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)))

  /** Chama a ferramenta pelo PowerShell do a1 e devolve { texto, erro } da resposta (ou null). */
  let chamadas = 0
  const chamar = async (nome, args) => {
    chamadas += 1
    const marca = `R${chamadas}`
    const corpo = JSON.stringify({ jsonrpc: '2.0', id: 10 + chamadas, method: 'tools/call', params: { name: nome, arguments: args } })
    await escrever(
      `$c = (Get-Content '${agentes}/a1.mcp.json' -Raw | ConvertFrom-Json).mcpServers.maozinha; ` +
        `$b = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${b64(corpo)}')); ` +
        `$r = Invoke-RestMethod -Method Post -Uri $c.url -Headers @{ Authorization = $c.headers.Authorization } -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($b)); ` +
        `$t = $r.result.content[0].text; $e = [bool]$r.result.isError; ` +
        `cls; Write-Output ('${marca}' + '<' + [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(([string]$e) + '|' + $t)) + '>')\r`,
    )
    const re = new RegExp(`${marca}<([A-Za-z0-9+/=]+)>`)
    if (!(await ate(() => re.test(limpo()), 80))) return null
    const bruto = deB64(re.exec(limpo())[1])
    const i = bruto.indexOf('|')
    return { erro: bruto.slice(0, i) === 'True', texto: bruto.slice(i + 1) }
  }

  const base = (id, x, y, largura = 200, altura = 120) => ({ id, caixa: { x, y, largura, altura }, z: 0, rev: 0, origem: { de: 'usuario' } })
  const sticky = (id, t, x, y) => ({ ...base(id, x, y), tipo: 'sticky', texto: t, cor: 'amarelo' })
  const ligarQuadro = (id, quadro, bloco) => ({
    op: 'ligar',
    conector: { id, de: { tipo: 'bloco', id: bloco }, para: { tipo: 'quadro', id: quadro }, cor: 'cinza', estilo: 'curvo', traco: 'tracejado', setas: 'fim', origem: { de: 'usuario' } },
  })
  const doc = async () => (await lousa.blocos.listar()).doc

  await passo('0 blocos do usuario', async () => {
    r.semClaude = (prova.dados.opcoes ?? []).includes('sem-claude')
    if (!r.semClaude) throw new Error('rode com a opcao sem-claude')
    await ate(() => /PS [^>]*>/.test(limpo()), 120)
    const criar = (bloco) => ({ op: 'criar', bloco })
    await lousa.blocos.aplicar([
      criar(sticky('b_user', 'Ideia do usuário', 40, 520)),
      criar({ ...base('b_fr', 320, 520, 500, 300), tipo: 'frame', titulo: 'Contexto', cor: 'cinza' }),
      criar(sticky('b_dentro', 'Dentro do frame', 360, 580)),
      criar(sticky('b_outro', 'Só do a2', 1400, 520)),
    ])
    await lousa.blocos.aplicar([ligarQuadro('c_u', 'a1', 'b_user'), ligarQuadro('c_f', 'a1', 'b_fr'), ligarQuadro('c_o', 'a2', 'b_outro')])
    r.docInicial = (await doc()).blocos.length
    await escrever(
      `Write-Output ('L' + 'IBERA=' + ((Get-Content '${agentes}/a1.settings.json' -Raw) -match 'mcp__maozinha__criar_blocos') + ((Get-Content '${agentes}/a1.settings.json' -Raw) -match 'mcp__maozinha__ler_blocos') + (Test-Path '${agentes}/a1.mcp.json'))\r`,
    )
    r.liberadas = await ate(() => /LIBERA=TrueTrueTrue/.test(limpo()))
  })

  await passo('1 ler_blocos', async () => {
    const l = await chamar('ler_blocos', {})
    r.ler = l && { erro: l.erro, inicio: l.texto.slice(0, 300) }
    r.lerVeUser = !!l && l.texto.includes('b_user')
    r.lerVeFrame = !!l && l.texto.includes('b_fr') && l.texto.includes('b_dentro')
    r.lerNaoVeOutro = !!l && !l.texto.includes('b_outro') && !l.texto.includes('Só do a2')
  })

  await passo('2 atualizar bloco do usuario', async () => {
    const a = await chamar('atualizar_blocos', { blocos: [{ id: 'b_user', rev: 0, texto: 'mudei' }] })
    r.atualizarUser = a?.texto ?? null
    r.recusouUser = !!a && /b_user: recusado: bloco do usuário/.test(a.texto)
    r.userIntacto = (await doc()).blocos.find((b) => b.id === 'b_user')?.texto === 'Ideia do usuário'
  })

  let criados = []
  await passo('3 criar_blocos', async () => {
    const c = await chamar('criar_blocos', {
      titulo: 'Onboarding',
      blocos: [
        { ref: 'a', tipo: 'sticky', texto: 'Abrir o app', x: 0, y: 0 },
        { ref: 'b', tipo: 'forma', forma: 'losango', texto: 'Tem conta?', x: 260, y: 0 },
        { ref: 'c', tipo: 'sticky', texto: 'Entrar', cor: 'verde', x: 520, y: 0 },
        { ref: 'd', tipo: 'sticky', texto: 'Criar conta', cor: 'azul', x: 260, y: 200 },
      ],
      conectores: [
        { de: 'a', para: 'b' },
        { de: 'b', para: 'c', rotulo: 'sim' },
        { de: 'b', para: 'd', rotulo: 'não' },
      ],
    })
    r.criar = c && { erro: c.erro, texto: c.texto.slice(0, 600) }
    const d = await doc()
    criados = d.blocos.filter((b) => b.origem.de === 'agente' && b.origem.quadroId === 'a1')
    r.criados = criados.length
    r.conectoresDoAgente = d.conectores.filter((k) => k.origem.de === 'agente').length
    r.naTela = await ate(() => criados.every((b) => !!q(`.react-flow__node[data-id="${b.id}"]`)), 40)
    r.aviso = (await ate(() => !!q('.lote-aviso'), 40)) ? q('.lote-aviso span')?.textContent ?? null : null
    // o agente corrige o que ele criou
    const sticky = criados.find((b) => b.tipo === 'sticky' && b.texto === 'Abrir o app')
    const u = sticky ? await chamar('atualizar_blocos', { blocos: [{ id: sticky.id, rev: 0, texto: 'Abrir o app pela 1ª vez' }] }) : null
    r.atualizarProprio = u?.texto ?? null
    r.atualizouProprio = (await doc()).blocos.some((b) => b.id === sticky?.id && b.texto === 'Abrir o app pela 1ª vez')
    // o lote nasce em lugar livre, as vezes fora da vista: enquadra tudo para a foto
    q('.react-flow__controls-fitview')?.click()
    await espera(800)
    await prova.foto('1-criado')
  })

  await passo('4 Desfazer', async () => {
    q('.lote-aviso .lote-desfazer')?.click()
    const ids = new Set(criados.map((b) => b.id))
    for (let i = 0; i < 40; i++) {
      const d = await doc()
      if (!d.blocos.some((b) => ids.has(b.id))) break
      await espera(250)
    }
    const d = await doc()
    r.semBlocosDoAgente = !d.blocos.some((b) => ids.has(b.id))
    r.semConectoresDoAgente = !d.conectores.some((k) => k.origem.de === 'agente')
    r.doUsuarioFicou = ['b_user', 'b_fr', 'b_dentro', 'b_outro'].every((id) => d.blocos.some((b) => b.id === id))
    r.avisoSumiu = await ate(() => !q('.lote-aviso'), 20)
    await espera(600)
    await prova.foto('2-desfeito')
    // Ctrl+Z traz o lote de volta, sem aviso novo
    await prova.eventos([
      { type: 'keyDown', keyCode: 'Control', modifiers: ['control'] },
      { type: 'keyDown', keyCode: 'z', modifiers: ['control'] },
      { type: 'keyUp', keyCode: 'z', modifiers: ['control'] },
      { type: 'keyUp', keyCode: 'Control' },
    ])
    let voltou = false
    for (let i = 0; i < 20 && !voltou; i++) {
      voltou = (await doc()).blocos.filter((b) => ids.has(b.id)).length === ids.size
      if (!voltou) await espera(250)
    }
    r.ctrlZVoltou = voltou
    await espera(800)
    r.semAvisoNovo = !q('.lote-aviso')
  })

  if (!r.lerVeUser || !r.recusouUser || !r.criados) r.saida = limpo().slice(-2000)
  desliga()
  r.ok =
    r.erros.length === 0 &&
    r.semClaude &&
    r.liberadas &&
    r.lerVeUser &&
    r.lerVeFrame &&
    r.lerNaoVeOutro &&
    r.recusouUser &&
    r.userIntacto &&
    r.criados === 5 &&
    r.conectoresDoAgente === 4 && // os 3 pedidos + o "criou" do quadro ao frame
    r.naTela &&
    r.aviso === 'Claude 1 criou 5 blocos' &&
    r.atualizouProprio &&
    r.semBlocosDoAgente &&
    r.semConectoresDoAgente &&
    r.doUsuarioFicou &&
    r.avisoSumiu &&
    r.ctrlZVoltou &&
    r.semAvisoNovo
  return r
})()
