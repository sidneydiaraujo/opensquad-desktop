// estado: casa
// opcoes: escuro
// Fatia 54: cada botao da tela some e volta sozinho pelos Ajustes ("Meu espaco"), a escolha fica guardada, o olho do mapa
// limpa a tela e a devolve, e sempre ha caminho de volta (mapa, Ctrl+virgula, Ctrl+K). Opcao `escuro`.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const todos = (s) => [...document.querySelectorAll(s)]
  const r = { erros: [] }
  const certo = (nome, ok) => {
    r[nome] = ok
    if (!ok) r.erros.push(nome)
  }
  for (let i = 0; i < 100 && !q('.minimapa .react-flow__minimap'); i++) await espera(150)
  await espera(1200)
  const tecla = (key, ctrlKey) => window.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey, bubbles: true, cancelable: true }))
  const ferramentas = () => todos('.barra-ferramentas-botao[data-ferramenta]').map((b) => b.dataset.ferramenta)
  const abrir = async () => {
    tecla(',', true)
    await espera(200)
    todos('.config-item').find((b) => b.textContent.includes('Meu espaço')).click()
    await espera(200)
  }
  const fechar = async () => {
    tecla('Escape', false)
    await espera(250)
  }
  const grupo = (nome) => q(`.ambiente-grupo[aria-label="${nome}"]`)
  const guardado = async () => JSON.parse((await window.lousa.preferencias.ler()).valores['lousa.ambiente'] ?? '[]')

  if (prova.dados.opcoes.includes('escuro')) {
    const b = (texto) => todos('button, [role="radio"]').find((x) => x.textContent.trim() === texto)
    tecla(',', true)
    await espera(300)
    b('Aparência').click()
    await espera(200)
    b('Escuro').click()
    await espera(300)
    await fechar()
    certo('temaEscuro', document.documentElement.dataset.tema === 'escuro')
  }
  const deFabrica = ferramentas()
  certo('tudoDeFabrica', deFabrica.length === 14 && !!q('.topo-marca-ilha') && !!q('.topo-busca') && !!q('.topo-ilha') && !!q('.controle-zoom'))
  await prova.foto('1-tudo')

  await abrir()
  certo('umaChavePorElemento', todos('.ambiente-peca').length === 28)
  await prova.foto('2-ajustes')
  // so tres de planejamento, sem a marca
  grupo('Planejamento').querySelector('.ambiente-todos').click()
  await espera(80)
  for (const id of ['sticky', 'seta', 'frame', 'marca']) {
    q(`.ambiente-peca[data-elemento="${id}"]`).click()
    await espera(60)
  }
  await prova.foto('3-ajustes-tres')
  await fechar()
  certo('soTresDePlanejamento', ferramentas().join() === 'novo-quadro,selecionar,mover,sticky,seta,frame')
  certo('marcaSaiu', !q('.topo-marca-ilha') && !q('.topo-luva'))
  certo('resto', !!q('.topo-busca') && !!q('.controle-zoom'))
  certo('guardou', (await guardado()).length === 9)
  await prova.foto('4-tres-de-planejamento')

  // o olho: tudo sai, o mapa fica, e volta o que estava
  q('.minimapa-olho').click()
  await espera(300)
  const vazio = () => !q('.barra-ferramentas') && !q('.controle-zoom') && !q('.topo-marca-ilha') && !q('.topo-ilha-caixa') && (q('.topo-direita')?.getBoundingClientRect().width ?? 0) === 0
  certo('telaLimpa', vazio() && !!q('.minimapa .react-flow__minimap'))
  certo('limpaNaoGrava', (await guardado()).length === 9)
  await prova.foto('5-tela-limpa')
  q('.minimapa-olho').click()
  await espera(300)
  certo('olhoDevolve', ferramentas().length === 6 && !!q('.topo-busca') && !q('.topo-marca-ilha'))

  // esconder tudo de vez: o mapa ganha a engrenagem, inclusive depois de recolhido
  await abrir()
  todos('.ambiente-topo .config-botao').find((b) => b.textContent === 'Esconder tudo').click()
  await espera(100)
  await fechar()
  certo('escondeuTudo', vazio())
  q('.minimapa .minimapa-recolher').click()
  await espera(250)
  certo('recolhido', !!q('.minimapa-bolinha') && !q('.minimapa'))
  await prova.foto('6-so-a-bolinha')
  q('.minimapa-bolinha').click()
  await espera(250)
  q('.minimapa-ajustes').click()
  await espera(250)
  certo('mapaAbreAEscolha', q('.config-secao')?.getAttribute('aria-label') === 'Meu espaço')
  await fechar()
  tecla('k', true)
  await espera(250)
  certo('ctrlKAbre', !!q('.paleta'))
  tecla('k', true)
  await espera(200)

  await abrir()
  todos('.ambiente-topo .config-botao').find((b) => b.textContent === 'Mostrar tudo').click()
  await espera(100)
  await fechar()
  certo('mostrouTudo', ferramentas().join() === deFabrica.join() && !!q('.topo-marca-ilha') && !!q('.topo-engrenagem') && !q('.minimapa-ajustes'))
  certo('nadaEscondido', (await guardado()).length === 0)
  r.ok = r.erros.length === 0
  return r
})()
