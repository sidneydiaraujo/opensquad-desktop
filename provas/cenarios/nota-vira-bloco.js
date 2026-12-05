// estado: casa
// Fatia 38 (T38.7): rode com a opcao `nota` (node provas/rodar.mjs nota-vira-bloco nota). O estado.json traz
// uma nota antiga (T26) de 320x30; ao abrir, ela vira um bloco de texto com o mesmo id, lugar e texto (a altura
// sobe ao minimo de 40), e nada de nota na tela. Depois da rodada, confira em saida/<rodada>/dados que o
// estado.json ainda tem `notas` e o blocos.json tem o bloco com `notasMigradas: true`. Foto: 1-bloco.
;(async () => {
  const { espera } = prova
  const r = {}
  const q = (s) => document.querySelector(s)
  const ate = async (condicao, vezes = 60) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return !!condicao()
  }

  await ate(() => q('[data-quadro="t1"] .xterm-rows'), 120)
  const doc = (await window.lousa.blocos.listar()).doc
  const bloco = doc.blocos.find((b) => b.id === 'nota-velha')
  r.virouBloco = bloco?.tipo === 'texto'
  r.caixa = bloco?.caixa
  r.mesmoLugar = JSON.stringify(bloco?.caixa) === JSON.stringify({ x: 40, y: 1060, largura: 320, altura: 40 })
  r.mesmoTexto = bloco?.texto === '# Lembrete\nrevisar o plano'
  r.tamanho = bloco?.tamanho
  r.notasMigradas = doc.notasMigradas === true
  r.semNotaNaTela = !q('.react-flow__node-nota') && !q('.botao-nova-nota')

  // enquadra o bloco para a foto
  r.naTela = await ate(() => !!q('.react-flow__node-bloco[data-id="nota-velha"]'))
  q('.react-flow__node-bloco[data-id="nota-velha"]')?.scrollIntoView?.()
  r.textoNaTela = q('.react-flow__node-bloco[data-id="nota-velha"]')?.textContent?.includes('Lembrete') ?? false
  // a gravacao do blocos.json e agrupada: espera ela sair antes de fechar
  await espera(2500)
  await prova.foto('1-bloco')

  r.ok = r.virouBloco && r.mesmoLugar && r.mesmoTexto && r.tamanho === 'm' && r.notasMigradas && r.semNotaNaTela && r.naTela && r.textoNaTela
  return r
})()
