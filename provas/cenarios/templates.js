// estado: casa
// Fatia 41, T41.5 (F5, templates). Documento de blocos vazio, com os terminais t1 e t2 na lousa:
// 1. o botao "Templates" da barra de ferramentas abre o painel com os 12; a busca "retro" deixa 1; limpar volta os 12;
// 2. um a um pelo painel (cada um num painel aberto de novo): o numero de blocos sobe o que o aviso diz, todos os
//    novos tem origem desse template e ficam selecionados, nenhum fica em cima de um terminal; um Ctrl+Z tira o
//    template inteiro e a lousa volta a zero bloco;
// 3. o Kanban de novo, ja selecionado: "Mandar ao agente" mostra as 2 perguntas dele; clicar numa poe o texto na caixa.
// Fotos: 1-painel, 2-<id> de cada template, 3-perguntas.
;(async () => {
  const { espera } = prova
  const r = { erros: [], inseridos: [] }
  const lousa = window.lousa
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const ate = async (condicao, vezes = 40) => {
    for (let i = 0; i < vezes && !(await condicao()); i++) await espera(250)
    return !!(await condicao())
  }
  const passo = async (nome, corpo) => {
    try {
      await corpo()
    } catch (e) {
      r.erros.push(`${nome}: ${String((e && e.stack) || e)}`)
    }
  }
  const preencher = (campo, valor) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(campo, valor)
    campo.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const atalho = async (keyCode, modifiers = []) => {
    await prova.eventos([{ type: 'keyDown', keyCode, modifiers }, { type: 'keyUp', keyCode, modifiers }])
    await espera(500)
  }
  const blocos = async () => (await lousa.blocos.listar()).doc.blocos
  const aviso = () => q('p.lousa-aviso[role=status]')?.textContent ?? ''
  const cruza = (a, b) => a.x < b.x + b.largura && b.x < a.x + a.largura && a.y < b.y + b.altura && b.y < a.y + a.altura
  const abrirPainel = async () => {
    q('[data-ferramenta="templates"]').click()
    return ate(() => todos('.templates-cartao').length > 0, 20)
  }

  await ate(() => !!q('[data-quadro="t1"]'), 60)
  await espera(1000)
  const quadros = (await lousa.lousa.carregar()).quadros.map((x) => ({ id: x.id, caixa: x.caixa }))

  await passo('1 painel', async () => {
    r.zeroNoInicio = (await blocos()).length === 0
    r.painelAbriu = await abrirPainel()
    r.cartoes = todos('.templates-cartao').length
    r.miniaturas = todos('.templates-cartao svg').length
    r.chips = todos('.templates-chip').map((c) => c.textContent)
    r.focoNaBusca = document.activeElement === q('.templates-busca')
    await prova.foto('1-painel')
    preencher(q('.templates-busca'), 'retro')
    await espera(300)
    r.comRetro = todos('.templates-nome').map((n) => n.textContent)
    preencher(q('.templates-busca'), '')
    await espera(300)
    r.limpo = todos('.templates-cartao').length
    await atalho('Escape')
    r.fechouComEsc = !q('.templates')
  })

  for (let i = 0; i < 12; i++) {
    await passo(`2 template ${i}`, async () => {
      if (!(await abrirPainel())) throw new Error('painel nao abriu')
      const nome = todos('.templates-nome')[i].textContent
      const antes = (await blocos()).length
      todos('.templates-cartao')[i].click()
      await ate(async () => (await blocos()).length > antes, 20)
      await ate(() => aviso().startsWith(nome), 20)
      const n = Number(/, (\d+) blocos$/.exec(aviso())?.[1] ?? -1)
      const novos = (await blocos()).filter((b) => b.origem.de === 'template')
      const id = novos[0]?.origem.templateId ?? `sem-id-${i}`
      await ate(() => todos('.react-flow__node.selected').length === novos.length, 20)
      const selecionados = todos('.react-flow__node.selected').map((x) => x.dataset.id)
      const emCima = novos.filter((b) => quadros.some((qd) => cruza(b.caixa, qd.caixa))).map((b) => b.id)
      q('.react-flow__controls-fitview')?.click()
      await espera(600)
      await prova.foto(`2-${id}`)
      q('.react-flow__pane')?.focus?.()
      await atalho('Z', ['control'])
      await ate(async () => (await blocos()).length === antes, 20)
      const depois = (await blocos()).length
      r.inseridos.push({
        nome,
        id,
        aviso: n,
        novos: novos.length,
        mesmoTemplate: novos.every((b) => b.origem.templateId === id),
        selecionados: selecionados.length === novos.length && novos.every((b) => selecionados.includes(b.id)),
        emCima,
        voltouAZero: depois === 0,
      })
    })
  }

  await passo('3 perguntas', async () => {
    if (!(await abrirPainel())) throw new Error('painel nao abriu')
    preencher(q('.templates-busca'), 'kanban')
    await espera(300)
    await atalho('Enter')
    await ate(() => !!q('.barra-selecao .barra-agente'), 20)
    q('.barra-selecao .barra-agente').click()
    await ate(() => !!q('.barra-mandar'), 20)
    r.perguntas = todos('.barra-mandar-pergunta').map((b) => b.textContent)
    todos('.barra-mandar-pergunta')[0]?.click()
    await espera(300)
    r.caixa = q('textarea.barra-mandar-pedido')?.value ?? null
    r.focoNaCaixa = document.activeElement === q('textarea.barra-mandar-pedido')
    await prova.foto('3-perguntas')
  })

  const ids = r.inseridos.map((x) => x.id)
  r.ok =
    r.erros.length === 0 &&
    r.zeroNoInicio &&
    r.painelAbriu &&
    r.cartoes === 12 &&
    r.miniaturas === 12 &&
    r.chips.length === 5 &&
    r.focoNaBusca &&
    r.comRetro.length === 1 &&
    /Retrospectiva/.test(r.comRetro[0] ?? '') &&
    r.limpo === 12 &&
    r.fechouComEsc &&
    r.inseridos.length === 12 &&
    new Set(ids).size === 12 &&
    r.inseridos.every((x) => x.novos > 0 && x.aviso === x.novos && x.mesmoTemplate && x.selecionados && x.emCima.length === 0 && x.voltouAZero) &&
    r.perguntas.length === 2 &&
    r.caixa === r.perguntas[0] &&
    r.focoNaCaixa
  return r
})()
