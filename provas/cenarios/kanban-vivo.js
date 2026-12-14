// estado: time
// Fatia 47 (D97): o kanban ao vivo na etiqueta presa ao terminal. Rodar com as opcoes `sem-claude ligados etiqueta`
// (os agentes abrem so o PowerShell; a1 -> a2 ligados; os quadros descem para a etiqueta caber). Opcao `escuro`.
// O PowerShell do a1 escreve o KANBAN.md inteiro a cada passo, como um agente faria:
// - o botao do kanban abre a etiqueta; ela mostra os cards do a1 e do a2 (ligado) e nao o de outro agente;
//   "Projeto todo" mostra os tres;
// - o card do a1 anda de Pendente para Executando (o ticket troca a sigla para EXEC.), o do a2 trava em Bloqueado
//   com o motivo, e o do a1 chega em Concluido: o selo conta 1 e a lista mostra o tempo por etapa;
// - minimo e maximo; fechar e reabrir guarda aberta/modo em preferencias (lousa.kanbanVivo);
// - o interruptor de ligar o kanban do agente mora na etiqueta.
// O alerta de permissao vem do gancho do Claude de verdade: fica nos testes de dados.ts, nao aqui.
// Fotos: 1-normal, 2-bloqueado, 3-concluidos, 4-minimo, 5-maximo.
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
  let saida = ''
  const desliga = window.lousa.terminais.aoDados((id, d) => {
    if (id === 'a1') saida = (saida + d).slice(-8000)
  })
  const CSI = new RegExp(String.fromCharCode(27) + '\\[[0-9;?]*[A-Za-z]', 'g')
  const limpo = () => saida.replace(CSI, '')

  const SECOES = ['📋 Pendente', '🔍 Em definição', '🛠️ Executando', '🧪 Testando', '🚧 Bloqueado / aguardando decisão', '⏳ Aguardando commit', '✅ Concluído']
  /** cards: [{ etapa, linha }] -> o arquivo inteiro, gravado pelo PowerShell do a1 em base64 (acento e emoji inteiros). */
  const gravar = async (cards) => {
    const corpo = SECOES.map((s, i) => `## ${s}\n${cards.filter((c) => c.etapa === i).map((c) => `${c.linha}\n`).join('')}`).join('\n')
    const texto = `# Kanban · app\n\n${corpo}`
    const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(texto)))
    await window.lousa.terminais.escrever(
      'a1',
      `[IO.File]::WriteAllText((Join-Path $PWD 'KANBAN.md'), [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${b64}')))\r`,
    )
  }
  const A = '- **Claude 1** · desenhar a etiqueta · skill: ux-ui-designer · 10:00'
  const B = '- **Claude 2** · tabela de tempos · skill: db-expert · 10:01'
  const C = '- **Outro agente** · fora do time · 10:02'
  const B_BLOQ = '- **Claude 2** · tabela de tempos · skill: db-expert · motivo: falta a chave do banco · 10:03'

  const et = () => q('[data-quadro="a1"] .kv-raiz')
  const tickets = () => todos('[data-quadro="a1"] .kv-tk').filter((t) => !t.classList.contains('s-pilha'))
  const ticketDe = (texto) => tickets().find((t) => (t.title ?? '').includes(texto))
  const botao = () => q('[data-quadro="a1"] .quadro-kanban')
  const clicarRotulo = (rotulo) => q(`[data-quadro="a1"] [aria-label="${rotulo}"]`)?.click()
  try {
    r.opcoes = prova.dados.opcoes
    r.semClaude = r.opcoes.includes('sem-claude') && r.opcoes.includes('ligados') && r.opcoes.includes('etiqueta')
    await ate(() => /app>/.test(limpo()), 120)
    if (r.opcoes.includes('escuro')) {
      document.querySelector('.topo-engrenagem')?.click()
      await ate(() => !!q('.config-janela'), 20)
      todos('.config-item').find((b) => b.textContent.includes('Aparência'))?.click()
      await ate(() => !!q('[aria-label="Tema da tela"] [role="radio"]'), 20)
      todos('[aria-label="Tema da tela"] [role="radio"]').find((b) => b.textContent === 'Escuro')?.click()
      await espera(400)
      q('.config-fechar')?.click()
      await ate(() => !q('.config-janela'), 12)
      r.tema = document.documentElement.dataset.tema
    }

    await gravar([{ etapa: 0, linha: A }, { etapa: 1, linha: B }, { etapa: 2, linha: C }])
    await espera(800)

    // o botao abre a etiqueta
    r.botaoFechado = botao()?.getAttribute('aria-pressed') === 'false'
    botao()?.click()
    r.abriu = await ate(() => !!et())
    r.botaoAberto = botao()?.getAttribute('aria-pressed') === 'true'
    r.doisDoTime = await ate(() => tickets().length === 2 && !!ticketDe('desenhar a etiqueta') && !!ticketDe('tabela de tempos'))
    r.semOutro = !ticketDe('fora do time')
    r.interruptorLigado = q('[data-quadro="a1"] .kv-liga')?.getAttribute('aria-checked') === 'true'
    // "Projeto todo" mostra o card do outro agente
    const escopo = () => q('[data-quadro="a1"] .kv-escopo')
    r.escopoAntes = escopo()?.textContent ?? ''
    escopo()?.click()
    r.projetoTodo = await ate(() => tickets().length === 3 && !!ticketDe('fora do time'), 20)
    escopo()?.click()
    await ate(() => tickets().length === 2, 20)

    // o card do a1 anda: Pendente -> Executando
    r.siglaFila = ticketDe('desenhar a etiqueta')?.querySelector('.kv-et')?.textContent
    await gravar([{ etapa: 2, linha: A }, { etapa: 1, linha: B }, { etapa: 2, linha: C }])
    r.andouExec = await ate(() => ticketDe('desenhar a etiqueta')?.classList.contains('s-exec') === true, 40)
    r.siglaExec = ticketDe('desenhar a etiqueta')?.querySelector('.kv-et')?.textContent
    r.numeroNoCanhoto = ticketDe('desenhar a etiqueta')?.querySelector('.kv-num')?.textContent ?? ''
    await espera(600)
    await prova.foto('1-normal')

    // o do a2 trava em Bloqueado com o motivo
    await gravar([{ etapa: 2, linha: A }, { etapa: 4, linha: B_BLOQ }, { etapa: 2, linha: C }])
    r.bloqueou = await ate(() => ticketDe('tabela de tempos')?.classList.contains('s-bloq') === true, 40)
    r.motivo = await ate(() => (et()?.textContent ?? '').includes('falta a chave do banco'), 20)
    await espera(600)
    await prova.foto('2-bloqueado')

    // o do a1 conclui: Testando, depois Concluido; o selo e a lista contam igual
    await gravar([{ etapa: 3, linha: A }, { etapa: 4, linha: B_BLOQ }, { etapa: 2, linha: C }])
    await ate(() => ticketDe('desenhar a etiqueta')?.classList.contains('s-test') === true, 40)
    await espera(1500)
    await gravar([{ etapa: 6, linha: A }, { etapa: 4, linha: B_BLOQ }, { etapa: 2, linha: C }])
    const selo = () => q('[data-quadro="a1"] [aria-label="1 concluídos. Abrir a lista"]')
    r.seloUm = await ate(() => !!selo(), 40)
    await espera(4500) // FEITO por 3 s e o voo para a pilha
    selo()?.click()
    r.listaAbriu = await ate(() => !!q('[data-quadro="a1"] [aria-label="Cards concluídos"]'), 20)
    r.linhasNaLista = todos('[data-quadro="a1"] [aria-label="Cards concluídos"] .kv-hr').length
    r.barraDeEtapas = todos('[data-quadro="a1"] [aria-label="Cards concluídos"] .kv-barra').length
    r.textoLista = (q('[data-quadro="a1"] [aria-label="Cards concluídos"]')?.textContent ?? '').slice(0, 300)
    await prova.foto('3-concluidos')
    q('[data-quadro="a1"] .kv-hi-volta')?.click()
    // a lista fica montada (anima a saida): quem diz se esta aberta e o data-hist da etiqueta
    r.listaFechou = await ate(() => !q('[data-quadro="a1"] .kv-etiqueta[data-hist]'), 20)
    await espera(1500)
    r.temConector = !!q('[data-quadro="a1"] .kv-conector path')

    // minimo e maximo
    clicarRotulo('Minimizar')
    r.minimo = await ate(() => q('[data-quadro="a1"] [data-modo="min"]') !== null, 20)
    await espera(700)
    await prova.foto('4-minimo')
    clicarRotulo('Restaurar')
    await ate(() => q('[data-quadro="a1"] [data-modo="normal"]') !== null, 20)
    clicarRotulo('Maximizar')
    r.maximo = await ate(() => q('[data-quadro="a1"] [data-modo="max"]') !== null, 20)
    await espera(1500)
    r.conectorNoMax = !!q('[data-quadro="a1"] .kv-conector path')
    await espera(900)
    await prova.foto('5-maximo')

    // fecha e reabre: o modo volta; a escolha fica em preferencias.json
    clicarRotulo('Fechar a etiqueta')
    r.fechou = await ate(() => !et(), 20)
    await espera(800)
    const prefs = await window.lousa.preferencias.ler()
    r.guardado = prefs.valores['lousa.kanbanVivo'] ?? ''
    botao()?.click()
    r.reabriuNoMax = await ate(() => q('[data-quadro="a1"] [data-modo="max"]') !== null, 20)
    clicarRotulo('Restaurar')
    await espera(500)
  } catch (e) {
    r.erros.push(String((e && e.stack) || e))
  }
  desliga()
  r.ok =
    r.erros.length === 0 &&
    r.semClaude &&
    r.botaoFechado &&
    r.abriu &&
    r.botaoAberto &&
    r.doisDoTime &&
    r.semOutro &&
    r.interruptorLigado &&
    r.projetoTodo &&
    r.siglaFila === 'FILA' &&
    r.andouExec &&
    r.siglaExec === 'EXEC.' &&
    /^#\d+$/.test(r.numeroNoCanhoto) &&
    r.bloqueou &&
    r.motivo &&
    r.seloUm &&
    r.listaAbriu &&
    r.linhasNaLista === 1 &&
    r.barraDeEtapas === 1 &&
    r.listaFechou &&
    r.temConector &&
    r.conectorNoMax &&
    r.minimo &&
    r.maximo &&
    r.fechou &&
    r.guardado.includes('"a1"') &&
    r.reabriuNoMax &&
    (!r.opcoes.includes('escuro') || r.tema === 'escuro')
  return r
})()
