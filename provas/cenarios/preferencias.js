// estado: demo
// depois-de-matar: preferencias-depois.js
// Fatia 46: as escolhas da tela moram no preferencias.json do main e sobrevivem a um app morto a forca.
// Fase 1 (este roteiro): ao abrir, o arquivo nasce (migracao do localStorage antigo, que aqui esta vazio); Ajustes >
// Agentes > "Mostrar o anel" > Sempre; o rodape mostra "Salvando…" e depois "Tudo salvo" SEM clicar em nada; o main
// ja tem a escolha; o botao Salvar confirma com a hora ("Tudo salvo · HH:MM"); o localStorage nao e mais usado.
// Depois o roteiro deixa o resultado parcial (prova.parcial) e o rodar.mjs MATA o app a forca (taskkill /f).
// Fase 2 (apoio/preferencias-depois.js): o app abre de novo na mesma pasta de dados e o anel segue em "Sempre".
// Fotos: 1-salvo (fase 1, rodape dos Ajustes), 2-reaberto (fase 2).
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const r = { erros: [] }
  const ate = async (condicao, vezes) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(100)
    return !!condicao()
  }
  const passo = async (nome, corpo) => {
    try {
      await corpo()
    } catch (e) {
      r.erros.push(`${nome}: ${String((e && e.stack) || e)}`)
    }
  }
  const estado = () => q('.config-rodape-estado')?.textContent ?? null
  const guardado = async () => await window.lousa.preferencias.ler()
  // o rodape muda em milissegundos: um observador anota cada texto que ele mostrou, em ordem
  const observar = () => {
    const vistos = []
    const alvo = q('.config-rodape')
    const obs = new MutationObserver(() => {
      const t = estado()
      if (t && vistos[vistos.length - 1] !== t) vistos.push(t)
    })
    obs.observe(alvo, { subtree: true, childList: true, characterData: true })
    return { vistos, parar: () => obs.disconnect() }
  }
  const hora = (t) => /^Tudo salvo · \d\d:\d\d$/.test(t ?? '')

  await ate(() => q('.topo-engrenagem'), 300)
  await espera(800)

  await passo('1 o arquivo nasce na primeira abertura', async () => {
    const lido = await guardado()
    r.arquivoNasceu = lido.existe === true
    // outras escolhas (ex.: a arvore do explorador) podem gravar logo na abertura; so o anel tem de estar ausente
    r.comecouSemAnel = !('lousa.contexto' in lido.valores)
  })

  await passo('2 mudar o anel para Sempre', async () => {
    q('.topo-engrenagem').click()
    await ate(() => q('.config-janela'), 40)
    ;[...document.querySelectorAll('.config-item')].find((b) => b.textContent.includes('Agentes'))?.click()
    await ate(() => q('[aria-label="Mostrar o anel"]'), 40)
    r.rodape = !!q('.config-rodape .config-salvar')
    r.botaoSalvar = q('.config-salvar')?.textContent ?? null
    r.estadoInicial = estado()
    const sempre = [...document.querySelectorAll('[aria-label="Mostrar o anel"] [role="radio"]')].find((b) => b.textContent === 'Sempre')
    r.antes = sempre?.getAttribute('aria-checked')
    const auto = observar()
    sempre.click()
    r.marcado = await ate(() => sempre.getAttribute('aria-checked') === 'true', 20)
    r.salvouSozinho = await ate(() => hora(estado()), 50) // a hora so aparece depois que o main confirmou
    auto.parar()
    r.textosDoAutomatico = auto.vistos
    r.viuSalvando = auto.vistos[0] === 'Salvando…'
    const lido = await guardado()
    r.noMain = JSON.parse(lido.valores['lousa.contexto'] ?? 'null')?.mostrar ?? null
  })

  await passo('3 botao Salvar', async () => {
    const botao = observar()
    q('.config-salvar').click()
    await espera(700)
    botao.parar()
    r.textosDoSalvar = botao.vistos
    r.salvou = botao.vistos[0] === 'Salvando…' && hora(botao.vistos[botao.vistos.length - 1])
    r.textoSalvo = estado()
    r.botaoLivre = q('.config-salvar')?.disabled === false
    r.localStorageVazio = localStorage.getItem('lousa.contexto') === null
    await prova.foto('1-salvo')
  })

  await passo('4 fechar os Ajustes nao descarta nada', async () => {
    q('.config-fechar')?.click()
    await ate(() => !q('.config-janela'), 20)
    const lido = await guardado()
    r.aindaNoMain = JSON.parse(lido.valores['lousa.contexto'] ?? 'null')?.mostrar ?? null
  })

  r.ok =
    r.erros.length === 0 &&
    r.arquivoNasceu && r.comecouSemAnel &&
    r.rodape && r.botaoSalvar === 'Salvar' && String(r.estadoInicial).startsWith('Tudo salvo') &&
    r.antes === 'false' && r.marcado && r.salvouSozinho && r.viuSalvando && r.noMain === 'sempre' &&
    r.salvou && r.botaoLivre && r.localStorageVazio && r.aindaNoMain === 'sempre'
  // o rodar.mjs ve o parcial.json, mata o app a forca e abre a fase 2; este roteiro nunca termina sozinho
  await prova.parcial(r)
  await new Promise(() => {})
})()
