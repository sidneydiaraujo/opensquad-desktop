// estado: time
// Fatia 33 (D52), rodar com a opcao sem-claude: os agentes abrem so o PowerShell.
// - abrir um agente cria o KANBAN.md na pasta do projeto (app e api), com as sete etapas (Pendente ... Concluído, com o bloqueio);
// - o kanban fica fora do git: `git check-ignore` o acha e o `git status` nao o lista;
// - o leitor abre o KANBAN.md e mostra a mudanca sozinho quando um "agente" (o PowerShell do a1)
//   cria um card e depois o move;
// - o campo de papel (nome do card) aparece num agente fora de time;
// - A22: a caixa "Kanban do projeto" do Novo quadro vem marcada no projeto com kanban; desmarcada, o agente novo fica sem;
// - A24: o interruptor da etiqueta do kanban (Fatia 47) mostra a escolha (a1 ligado, o novo desligado) e liga o kanban.
// - A33: o botao "celular" do a1 liga, fica salvo e o agente reabre (para vir com o --remote-control).
// (A linha de comando com a regra e coberta pelos testes de alvo e comandos.) Fotos: 1-kanban, 2-movido, 3-novo, 4-cabecalho.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const duploCliqueNaLousa = () => {
    const pano = document.querySelector('.react-flow__pane')
    const c = pano.getBoundingClientRect()
    pano.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: c.left + c.width / 2, clientY: c.bottom - 140 }))
  }
  const r = { erros: [] }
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
  const leitor = () => q('.leitor')?.textContent ?? ''
  try {
    r.semClaude = (prova.dados.opcoes ?? []).includes('sem-claude')
    await ate(() => /app>/.test(limpo()), 120)

    // o arquivo existe e tem as etapas (o PowerShell do a1 esta na pasta app)
    await window.lousa.terminais.escrever(
      'a1',
      "Write-Output ('K' + 'SECOES=' + (Select-String -Path KANBAN.md -Pattern '^## ').Count); " +
        "Write-Output ('K' + 'IGN=' + (git check-ignore KANBAN.md)); " +
        "Write-Output ('K' + 'ST=' + ((git status --porcelain) -join ',') + '|')\r",
    )
    r.secoes = await ate(() => /KSECOES=7/.test(limpo()))
    await ate(() => /KST=[^\n]*\|/.test(limpo()))
    r.foraDoGit = /KIGN=KANBAN\.md/.test(limpo()) && !/KST=[^\n|]*KANBAN/.test(limpo())

    // duas pastas com agente: um KANBAN.md em cada
    await ate(() => todos('.arvore-linha[title="KANBAN.md"]').length >= 2)
    r.kanbansNaArvore = todos('.arvore-linha[title="KANBAN.md"]').length
    if (r.kanbansNaArvore === 0) {
      r.naArvore = todos('.arvore-linha').map((l) => l.title)
      await prova.foto('0-arvore')
    }

    todos('.arvore-linha[title="KANBAN.md"]')[0].click()
    r.abriuNoLeitor = await ate(() => leitor().includes('Bloqueado / aguardando decisão'))

    // um "agente" cria um card...
    await window.lousa.terminais.escrever('a1', "Add-Content KANBAN.md '- **Testador** card-da-prova'\r")
    r.cardApareceu = await ate(() => leitor().includes('card-da-prova'))
    await prova.foto('1-kanban')
    // ...e depois o move (aqui, troca o texto do mesmo card)
    await window.lousa.terminais.escrever(
      'a1',
      "(Get-Content KANBAN.md -Encoding utf8) -replace 'card-da-prova', 'card-movido' | Set-Content KANBAN.md -Encoding utf8\r",
    )
    r.cardMudou = await ate(() => leitor().includes('card-movido') && !leitor().includes('card-da-prova'))
    // emoji e acento continuam inteiros depois que um agente mexeu no arquivo
    r.letrasInteiras = leitor().includes('⏳ Aguardando commit') && leitor().includes('Mãozinha')
    r.seloAtualizado = !!q('.leitor-atualizado')
    await prova.foto('2-movido')

    // agente fora de time: tem o campo do papel (o nome nos cards)
    r.papelForaDoTime = !!q('[data-quadro="a3"] .papel-quadro')

    // A22: "Novo quadro" traz a caixa do kanban, ja marcada no projeto que tem um; desmarcada, o
    // agente novo guarda a escolha e nenhum KANBAN.md a mais aparece
    duploCliqueNaLousa()
    await ate(() => !!q('.novo-quadro'))
    todos('.pasta-escolha').find((e) => e.querySelector('strong')?.textContent === 'app')?.click()
    const t0 = performance.now()
    r.temKanbanApp = await window.lousa.repos.temKanban('r1')
    r.msTemKanban = Math.round(performance.now() - t0)
    // a resposta do main chega depois do clique na pasta: espera a frase dela
    await ate(() => (q('.novo-kanban small')?.textContent ?? '').includes('já tem'), 20)
    r.caixaMarcada = q('.novo-kanban input')?.checked === true
    r.dicaKanban = q('.novo-kanban small')?.textContent ?? ''
    await prova.foto('3-novo')
    q('.novo-kanban input')?.click()
    await espera(200)
    r.desmarcou = q('.novo-kanban input')?.checked === false
    const antes = (await window.lousa.lousa.carregar()).quadros.map((x) => x.id)
    q('.novo-botoes .botao-principal')?.click()
    await ate(() => todos('[data-quadro]').length > antes.length, 40)
    const novo = (await window.lousa.lousa.carregar()).quadros.find((x) => !antes.includes(x.id))
    r.novoSemKanban = novo?.tipo === 'agente' && novo.kanban === false
    await espera(1500)
    r.umKanbanPorPasta = todos('.arvore-linha[title="KANBAN.md"]').length === r.kanbansNaArvore

    // A24 (Fatia 47): o botao "kanban" do cabecalho abre a etiqueta; o interruptor dela liga o kanban do agente novo
    const botao = () => q(`[data-quadro="${novo?.id}"] .quadro-kanban`)
    const chaveKanban = (id) => q(`[data-quadro="${id}"] .kv-liga`)
    await ate(() => !!botao(), 20)
    botao()?.click()
    await ate(() => !!chaveKanban(novo?.id), 20)
    r.botaoDesligado = chaveKanban(novo?.id)?.getAttribute('aria-checked') === 'false'
    q('[data-quadro="a1"] .quadro-kanban')?.click()
    await ate(() => !!chaveKanban('a1'), 20)
    r.botaoA1Ligado = chaveKanban('a1')?.getAttribute('aria-checked') === 'true'
    chaveKanban(novo?.id)?.click()
    r.botaoLigou = await ate(() => chaveKanban(novo?.id)?.getAttribute('aria-checked') === 'true', 20)
    await ate(() => !chaveKanban(novo?.id)?.disabled, 20)
    r.avisoDoBotao = chaveKanban(novo?.id)?.title ?? ''
    r.salvouLigado = (await window.lousa.lousa.carregar()).quadros.find((x) => x.id === novo?.id)?.kanban === true
    // fecha as etiquetas antes do celular
    for (const id of [novo?.id, 'a1']) q(`[data-quadro="${id}"] .quadro-kanban`)?.click()
    await espera(500)

    // A33: o celular do a1 (sem Claude: reabre na hora e o PowerShell novo mostra o prompt)
    const celular = () => q('[data-quadro="a1"] .quadro-celular')
    // F15a: o botao abre a janela do celular; a chave dentro dela liga
    const chave = () => q('.janela-celular [role="switch"]')
    celular()?.click()
    await ate(() => !!chave(), 20)
    r.celularDesligado = chave()?.getAttribute('aria-checked') === 'false'
    saida = ''
    chave()?.click()
    r.celularLigou = await ate(() => chave()?.getAttribute('aria-checked') === 'true', 20)
    todos('.janela-celular button').find((b) => b.textContent.trim() === 'Pronto')?.click()
    r.celularSalvo = (await window.lousa.lousa.carregar()).quadros.find((x) => x.id === 'a1')?.celular === true
    // sem-claude nao digita o comando (a linha com --remote-control fica nos testes de alvo e comandos)
    r.reabriuComCelular = await ate(() => /app>/.test(limpo()), 80)
    await prova.foto('4-cabecalho')
  } catch (e) {
    r.erros.push(String((e && e.stack) || e))
  }
  desliga()
  r.ok =
    r.erros.length === 0 &&
    r.semClaude &&
    r.secoes &&
    r.foraDoGit &&
    r.kanbansNaArvore >= 2 &&
    r.abriuNoLeitor &&
    r.cardApareceu &&
    r.cardMudou &&
    r.letrasInteiras &&
    r.papelForaDoTime &&
    r.temKanbanApp &&
    r.caixaMarcada &&
    r.dicaKanban.includes('já tem um KANBAN.md') &&
    r.desmarcou &&
    r.novoSemKanban &&
    r.umKanbanPorPasta &&
    r.botaoDesligado &&
    r.botaoA1Ligado &&
    r.botaoLigou &&
    r.salvouLigado &&
    r.celularDesligado &&
    r.celularLigou &&
    r.celularSalvo &&
    r.reabriuComCelular
  return r
})()
