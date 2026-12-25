// estado: preparo
// D112, COM CLAUDE E CODEX DE VERDADE (contas pessoais; UMA mensagem curta em cada). Cada um comeca uma tarefa e e posto
// para dormir no meio dela, pela lua; ao acordar, a mesma conversa volta (a mensagem dada esta na tela) e a caixa espera.
// Travas do Codex (codex-vivo): nenhuma tecla com a lista de conversas na tela, um Enter so. Fotos: 1-trabalhando, 2-dormindo, 3-acordado.
;(async () => {
  const { espera } = prova
  const r = { erros: [], estados: { a1: [], x1: [] } }
  const q = (s) => document.querySelector(s)
  const IDS = ['a1', 'x1']
  const texto = (id) => [...document.querySelectorAll(`[data-quadro="${id}"] .xterm-rows > div`)].map((d) => d.textContent).join('\n')
  const junto = (id) => texto(id).replace(/\s+/g, '')
  const ate = async (c, vezes) => {
    for (let i = 0; i < vezes && !c(); i++) await espera(250)
    return !!c()
  }
  const lista = () => /Agent command center\s+Group|enter open · n new/i.test(texto('x1'))
  const fase = {}
  window.lousa.preparo.aoMudar((id, f) => (fase[id] = f))
  window.lousa.terminais.aoEstado((id, aviso) => r.estados[id]?.push(aviso.estado))
  const caixa = { a1: () => /❯|>/.test(texto('a1')), x1: () => /Ask Codex|\? for shortcuts|context left|·/.test(texto('x1')) && !lista() }

  r.prontos = await ate(() => IDS.every((id) => fase[id] === 'pronto'), 320)
  r.fase = { ...fase }
  await espera(5000)
  const PEDIDO = 'Escreva os numeros de 1 a 300 por extenso, um por linha, sem usar ferramentas.'
  for (const id of IDS) {
    if (!r.prontos || !caixa[id]()) {
      r.erros.push(`${id}: a caixa nao esta na tela; nenhuma tecla`)
      continue
    }
    await window.lousa.terminais.escrever(id, PEDIDO)
    await espera(1500)
    if (!junto(id).includes('Escrevaosnumerosde1a300')) {
      r.erros.push(`${id}: o texto nao entrou; nenhum Enter`)
      continue
    }
    await window.lousa.terminais.escrever(id, '\r')
  }
  if (r.erros.length === 0) {
    r.trabalhando = await ate(() => IDS.every((id) => r.estados[id].at(-1) === 'trabalhando'), 100)
    await espera(3000)
    await prova.foto('1-trabalhando')
    r.pergunta = {}
    for (const id of IDS) {
      q(`[data-quadro="${id}"] .botao-dormir`).click()
      await espera(200)
      r.pergunta[id] = /no meio de uma tarefa/.test(q(`[data-quadro="${id}"] .fechar-pergunta`)?.textContent ?? '')
      q(`[data-quadro="${id}"] .fechar-pergunta .botao-principal`)?.click()
    }
    r.dormiram = await ate(() => IDS.every((id) => q(`[data-quadro="${id}"] .quadro-dormindo`)), 40)
    await prova.foto('2-dormindo')
    await espera(2000)
    for (const id of IDS) fase[id] = null
    for (const id of IDS) q(`[data-quadro="${id}"] .quadro-dormindo-acordar`)?.click()
    r.voltaram = await ate(() => IDS.every((id) => fase[id] === 'pronto'), 320)
    r.mesmaConversa = {}
    for (const id of IDS) r.mesmaConversa[id] = await ate(() => junto(id).includes('Escrevaosnumerosde1a300'), 60)
    await espera(1500)
    // acordar nao recomeca a tarefa sozinho: nao gasta sem pedir
    r.quietos = Object.fromEntries(IDS.map((id) => [id, !/esc to interrupt/i.test(texto(id))]))
    await prova.foto('3-acordado')
  }
  r.tela = Object.fromEntries(IDS.map((id) => [id, texto(id).split('\n').filter((l) => l.trim()).slice(-12)]))
  r.ok = r.erros.length === 0 && r.trabalhando && r.dormiram && r.voltaram && IDS.every((id) => r.pergunta[id] && r.mesmaConversa[id] && r.quietos[id])
  return r
})()
