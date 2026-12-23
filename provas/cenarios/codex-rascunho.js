// estado: codex
// D108, COM CODEX DE VERDADE (conta "Codex pessoal"; nenhuma mensagem, so o /compact numa conversa vazia). Compactar
// pelo Mãozinha com texto na caixa: 1. duas linhas com acento; 2. uma colagem grande (o Codex mostra so
// "[Pasted Content ...]"). Nos dois a conversa compacta e o rascunho volta, sem ser enviado. Fotos: 1-antes, 2-depois,
// 3-colagem.
;(async () => {
  const { espera } = prova
  const r = { erros: [], estados: [] }
  const tela = () => [...document.querySelectorAll('[data-quadro="x1"] .xterm-rows > div')].map((d) => d.textContent).join('\n')
  const fim = () => tela().split('\n').filter((l) => l.trim()).slice(-9)
  const w = (t) => window.lousa.terminais.escrever('x1', t)
  const ESC = String.fromCharCode(27)
  const colar = (t) => w(`${ESC}[200~${t}${ESC}[201~`)
  const ate = async (f, vezes) => {
    for (let i = 0; i < vezes && !f(); i++) await espera(250)
    return !!f()
  }
  const vezes = (re) => (tela().match(re) ?? []).length
  window.lousa.terminais.aoEstado((id, a) => id === 'x1' && r.estados.push(a.estado))
  try {
    const pronto = await ate(() => /Ask Codex|\? for shortcuts/.test(tela()), 200)
    await espera(6000)
    if (!pronto || /Agent command center/i.test(tela())) throw new Error('o Codex nao chegou a caixa; nenhuma tecla dada')

    await colar('primeira linha\nsegunda linha com acento é')
    await espera(1200)
    await prova.foto('1-antes')
    await window.lousa.agentes.compactar('x1')
    r.compactou = await ate(() => vezes(/Context compacted/g) === 1, 120)
    r.voltou = await ate(() => /› primeira linha/.test(tela()) && /segunda linha com acento é/.test(tela()), 20)
    r.telaDepois = fim()
    await prova.foto('2-depois')

    await w('\x03')
    await espera(1500)
    await colar('linha de uma colagem comprida\n'.repeat(60))
    await espera(1500)
    r.marca = /\[Pasted Content[^\]]*\]/.exec(tela())?.[0] ?? null
    await window.lousa.agentes.compactar('x1')
    r.compactou2 = await ate(() => vezes(/Context compacted/g) === 2, 120)
    r.voltou2 = await ate(() => !!r.marca && tela().includes('› ' + r.marca), 20)
    r.telaColagem = fim()
    await prova.foto('3-colagem')
    await espera(1500)
    r.semAlarme = !r.estados.includes('terminou')
  } catch (e) {
    r.erros.push(String(e))
  }
  r.ok = r.erros.length === 0 && r.compactou && r.voltou && r.compactou2 && r.voltou2 && r.semAlarme
  return r
})()
