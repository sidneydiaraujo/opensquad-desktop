// estado: agente
// Fatia 40, T40.5: COM CLAUDE DE VERDADE (conta Pessoal; manda UMA mensagem ao modelo). Mede se a colagem do
// teto (TETO_CONTEXTO.letras = 12 000) chega inteira no Claude pelo caminho do produto: 60 stickies (o teto
// de blocos) mandados ao a1 pelo blocos:enviar, que poe o texto na fila e digita quando o agente para.
// O tamanho e acertado sem mandar nada: com texto grande demais o envio so devolve o aviso com as letras,
// e duas medidas dao a conta para ficar logo abaixo do teto. O primeiro sticky comeca com INICIO-7319 e o
// ultimo termina com FIM-7319; o pedido manda responder so com a primeira palavra, a ultima e quantos
// blocos ha. A resposta tem de trazer INICIO-7319, FIM-7319 e 60. Se nao trouxer: baixar o teto (D78).
// Fotos: 1-colado, 2-resposta.
;(async () => {
  const { espera } = prova
  const lousa = window.lousa
  const r = { erros: [] }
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
  const TETO = 12_000
  const ALVO = TETO - 60
  const N = 60
  const PEDIDO =
    'Responda só com três coisas, separadas por espaço: a primeira palavra do primeiro bloco, a última palavra do último bloco e quantos blocos há.'
  const enchimento = (k, i) => 'palavra '.repeat(Math.ceil(k / 8) + 1).slice(0, k).trim() + ` ${i}`
  const textoDo = (i, k) => {
    const n = `N${String(i + 1).padStart(2, '0')}`
    if (i === 0) return `INICIO-7319 ${n} ${enchimento(k, i)}`
    if (i === N - 1) return `${n} ${enchimento(k, i)} FIM-7319`
    return `${n} ${enchimento(k, i)}`
  }
  // 10 colunas a direita do a1 (x 40..940): b1 e o de cima a esquerda, b60 o de baixo a direita
  const sticky = (i, k) => ({
    id: `b_c${i}`, tipo: 'sticky', cor: 'amarelo', texto: textoDo(i, k), z: 0, rev: 0, origem: { de: 'usuario' },
    caixa: { x: 1000 + (i % 10) * 110, y: 40 + Math.floor(i / 10) * 70, largura: 100, altura: 60 },
  })
  const ids = Array.from({ length: N }, (_, i) => `b_c${i}`)
  const recriar = async (k) => {
    const atuais = (await lousa.blocos.listar()).doc?.blocos ?? []
    if (atuais.length > 0) await lousa.blocos.aplicar([{ op: 'remover', ids: atuais.map((b) => b.id) }])
    await lousa.blocos.aplicar(ids.map((_, i) => ({ op: 'criar', bloco: sticky(i, k) })))
  }
  // so mede: com o texto acima do teto o envio devolve o aviso e nada vai para a fila
  const medir = async (k) => {
    await recriar(k)
    const resp = await lousa.blocos.enviar(ids, ['a1'], PEDIDO)
    const m = /\((\d+) blocos, (\d+) letras\)/.exec(resp.aviso ?? '')
    if (!m || resp.enviados.length > 0) throw new Error(`a medida mandou de verdade: ${JSON.stringify(resp)}`)
    return Number(m[2])
  }

  await passo('abrir', async () => {
    await ate(() => document.querySelector('[data-quadro="a1"] .xterm-rows'), 200)
    if (await ate(() => /trust/i.test(texto('a1')), 120)) {
      await lousa.terminais.escrever('a1', '\x1b[B')
      await ate(() => /❯\s*(\d\.\s*)?Yes/.test(texto('a1')), 20)
      await lousa.terminais.escrever('a1', '\r')
    }
    const paineis = []
    lousa.agentes.aoPainel((quadroId, painel) => quadroId === 'a1' && paineis.push(painel))
    r.pronto = await ate(() => paineis.length > 0, 160)
  })

  await passo('medir', async () => {
    const l1 = await medir(150)
    const l2 = await medir(200)
    const porLetra = (l2 - l1) / 50
    r.k = 150 - Math.ceil((l1 - ALVO) / porLetra)
    r.medidas = { l1, l2, porLetra }
    await recriar(r.k)
  })

  await passo('mandar', async () => {
    const resp = await lousa.blocos.enviar(ids, ['a1'], PEDIDO)
    r.envio = resp
    r.mandou = resp.enviados.length === 1 && resp.enviados[0] === 'a1'
    // o resumo da colagem que o Claude mostra na caixa ("[Pasted text #1 +N lines]")
    r.viuColagem = await ate(() => /Pasted text/i.test(texto('a1')), 120)
    r.resumoColagem = (texto('a1').match(/\[Pasted text[^\]]*\]/i) ?? [])[0] ?? null
    await prova.foto('1-colado')
  })

  await passo('resposta', async () => {
    // o Claude mostra a colagem inteira na conversa depois de mandar: a resposta vem depois do fim do JSON
    const depoisDoJson = () => (texto('a1').includes('</json-canvas>') ? texto('a1').split('</json-canvas>').at(-1) : '')
    const respondeu = () => /FIM-7319/.test(depoisDoJson())
    r.respondeu = await ate(respondeu, 480)
    await espera(1500)
    r.jsonFechou = texto('a1').includes('"edges":[]}</json-canvas>')
    const depois = depoisDoJson()
    r.resposta = depois
      .split('\n')
      .filter((l) => /7319|\b60\b/.test(l))
      .map((l) => l.trim())
    const junto = r.resposta.join(' ')
    r.primeira = junto.includes('INICIO-7319')
    r.ultima = junto.includes('FIM-7319')
    r.sessenta = /\b60\b/.test(junto)
    await prova.foto('2-resposta')
    await lousa.terminais.escrever('a1', '\x03')
    await espera(500)
    await lousa.terminais.escrever('a1', '\x03')
    await espera(1500)
  })

  r.letrasMandadas = r.k ? r.medidas.l1 - (150 - r.k) * r.medidas.porLetra : null
  r.ok = r.erros.length === 0 && r.pronto && r.mandou && r.envio?.aviso === null && r.primeira && r.ultima && r.sessenta && r.jsonFechou
  return r
})()
