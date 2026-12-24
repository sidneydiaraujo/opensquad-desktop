// estado: demo
// Fatia 20 (T20.1 + T20.2) e F44, sem Claude: o uso de cada conta vem pelo `prova.ipc('perfis:usoMudou')`,
// como o main manda quando um agente da conta conta os limites (a juntada no main tem teste).
// - ao abrir: `perfis.uso()` vazio, nenhuma tag no topo e o painel diz "Nenhuma conta logada";
// - a ilha do meio nao tem mais a bolinha com a letra das contas (so a tag das PRO, so quem tem dado);
// - Principal 42% / 18%: a tag com duas barras (sessao em cima, semana embaixo), a dica "Sessão 42% · zera em 2h10"
//   e a semana, o balao ao clicar e o painel da ilha com as duas barras e os numeros;
// - Pessoal 92% / 75% visto ha 2 h: vermelha e ambar, mas em cinza (dado velho) e "visto há 2 h";
// - a opcao "uso a vista" nao existe mais nos Ajustes (Agentes).
// Fotos: 1-tag, 2-balao, 3-dica, 4-painel.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  // F9a: a engrenagem abre a janela de Configuracoes; cada parte antiga mora numa secao dela
  const abrirAjustes = async (nome) => {
    if (!document.querySelector('.config-janela')) document.querySelector('.topo-engrenagem').click()
    for (let i = 0; i < 40 && !document.querySelector('.config-janela'); i++) await prova.espera(100)
    ;[...document.querySelectorAll('.config-item')].find((b) => b.textContent.includes(nome))?.click()
    await prova.espera(300)
  }
  const fecharAjustes = async () => {
    document.querySelector('.config-fechar')?.click()
    await prova.espera(300)
  }
  const r = {}
  const MIN = 60_000
  const ate = async (condicao, vezes) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return condicao()
  }
  const barras = (conta) =>
    [...document.querySelectorAll(`[data-conta="${conta}"] .uso-cheio`)].map((b) => ({
      largura: b.style.width,
      classe: b.className.replace('uso-cheio ', ''),
    }))

  await ate(() => q('.topo-ilha'), 120)
  // o uso do Codex vem do arquivo da conta de verdade deste PC (D101): aqui so interessa o Claude, que comeca vazio
  r.usoAoAbrir = (await window.lousa.perfis.uso()).filter((u) => !u.perfilId.startsWith('cx:'))
  r.semTagAoAbrir = !q('.topo-tag-uso') && !q('[data-conta].tag-uso')
  r.semLetrasNaIlha = !q('.topo-contas') && !q('.icone-conta') && !q('.topo-ilha .ilha-mono')
  r.semChipDaPasta = !q('.topo-pasta')
  q('.topo-ilha .ilha-abrir').click()
  await espera(300)
  r.painelSemPro = q('.ilha-col-uso .ilha-vazio')?.textContent ?? null
  q('.topo-ilha .ilha-abrir').click()
  await espera(200)

  const agora = Date.now()
  const sexta = new Date(agora + 3 * 24 * 60 * MIN)
  sexta.setHours(9, 0, 0, 0)
  await prova.ipc('perfis:usoMudou', {
    perfilId: 'principal',
    cincoHoras: { usado: 42, zeraEm: agora + 130 * MIN - 1000 },
    semana: { usado: 18, zeraEm: sexta.getTime() },
    quando: agora,
  })
  await ate(() => q('[data-conta="principal"].tag-uso'), 20)
  // D101: toda conta logada tem o widget, mesmo antes do primeiro dado
  await ate(() => q('[data-conta="pessoal"].tag-uso'), 60) // o login de cada conta demora a ser lido
  r.pessoalSemTagAntes = !q('[data-conta="pessoal"].tag-uso')
  await prova.ipc('perfis:usoMudou', {
    perfilId: 'pessoal',
    cincoHoras: { usado: 92, zeraEm: agora + 30 * MIN },
    semana: { usado: 75, zeraEm: sexta.getTime() },
    quando: agora - 2 * 60 * MIN,
  })
  await ate(() => q('[data-conta="pessoal"].tag-uso'), 20)
  await espera(400)
  r.principal = barras('principal')
  r.pessoal = barras('pessoal')
  r.pessoalVelho = !!q('[data-conta="pessoal"].tag-uso.uso-velho')
  r.semBalaoNemLetra = !q('.balao-conta') && !q('.tag-uso .ilha-mono')
  r.tagArrastavel = q('[data-conta="principal"].tag-uso')?.draggable === true
  // a tag fica ao lado da ilha, a 8 px, as duas centradas juntas na janela
  const ilha = q('.topo-ilha').getBoundingClientRect()
  const tag = q('.topo-tag-uso').getBoundingClientRect()
  r.vao = Math.round(tag.left - ilha.right)
  r.centro = Math.round((ilha.left + tag.right) / 2 - window.innerWidth / 2)
  r.tagNaMesmaAltura = Math.round(tag.top) === Math.round(ilha.top) && Math.round(tag.height) === Math.round(ilha.height)
  await prova.foto('1-tag')

  // a dica: conta, as linhas do uso e "visto"
  const dica = (conta) => [...(q(`[data-conta="${conta}"].tag-uso`)?.parentElement?.querySelector('.tag-uso-dica')?.children ?? [])].map((d) => d.textContent)
  r.dicaPrincipal = dica('principal')
  r.dicaPessoal = dica('pessoal')
  r.dicaEscondida = getComputedStyle(q('.tag-uso-dica')).opacity === '0'
  r.pessoalDicaCores = [...q('[data-conta="pessoal"].tag-uso').parentElement.querySelectorAll('.tag-uso-linha')].map((n) => n.className)
  // o mouse de verdade em cima da tag: a dica aparece (opacidade 1) e tira a foto; fora, some de novo
  const alvo = q('[data-conta="principal"].tag-uso').getBoundingClientRect()
  await prova.eventos([{ type: 'mouseMove', x: Math.round(alvo.left + alvo.width / 2), y: Math.round(alvo.top + alvo.height / 2) }])
  await ate(() => getComputedStyle(q('[data-conta="principal"].tag-uso').parentElement.querySelector('.tag-uso-dica')).opacity === '1', 12)
  r.dicaAparece = getComputedStyle(q('[data-conta="principal"].tag-uso').parentElement.querySelector('.tag-uso-dica')).opacity === '1'
  await prova.foto('3-dica')
  await prova.eventos([{ type: 'mouseMove', x: 400, y: 500 }])
  await espera(400)

  q('[data-conta="principal"].tag-uso').click()
  await espera(300)
  r.balaoPrincipal = [...document.querySelectorAll('.uso-balao > div')].map((d) => d.textContent)
  await prova.foto('2-balao')
  q('[data-conta="principal"].tag-uso').click()
  await espera(200)
  r.balaoFechou = !q('.balao-conta')
  q('[data-conta="pessoal"].tag-uso').click()
  await espera(300)
  r.balaoPessoal = [...document.querySelectorAll('.uso-balao > div')].map((d) => d.textContent)
  r.balaoPessoalCinza = !!q('.uso-balao.uso-velho')
  q('[data-conta="pessoal"].tag-uso').click()
  await espera(200)

  // o painel da ilha: so as PRO, cada uma com as duas barras e os numeros
  q('.topo-ilha .ilha-abrir').click()
  await espera(300)
  const cota = (conta) => ({
    barras: [...document.querySelectorAll(`[data-cota="${conta}"] .ilha-cota-barra .uso-cheio`)].map((b) => `${b.style.width} ${b.className.replace('uso-cheio ', '')}`),
    numeros: [...document.querySelectorAll(`[data-cota="${conta}"] .uso-numero`)].map((n) => n.textContent),
    textos: [...document.querySelectorAll(`[data-cota="${conta}"] small`)].map((n) => n.textContent),
  })
  r.cotaPrincipal = cota('principal')
  r.cotaPessoal = cota('pessoal')
  r.cotasNoPainel = document.querySelectorAll('.ilha-col-uso .ilha-cota').length
  r.painelVazioSumiu = !q('.ilha-col-uso .ilha-vazio')
  await prova.foto('4-painel')
  q('.topo-ilha .ilha-abrir').click()
  await espera(200)

  // a opcao "uso a vista" saiu dos Ajustes
  await abrirAjustes('Agentes')
  r.semOpcaoAVista = ![...document.querySelectorAll('.config-janela button')].some((b) => b.textContent === 'Só no clique' || b.textContent === 'À vista')
  await fecharAjustes()

  const dia = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][sexta.getDay()]
  r.ok =
    r.usoAoAbrir.length === 0 &&
    r.semTagAoAbrir &&
    r.semLetrasNaIlha &&
    r.semChipDaPasta &&
    r.painelSemPro === 'Nenhuma conta logada' &&
    !r.pessoalSemTagAntes &&
    JSON.stringify(r.principal) ===
      JSON.stringify([
        { largura: '42%', classe: 'uso-normal' },
        { largura: '18%', classe: 'uso-normal' },
      ]) &&
    JSON.stringify(r.pessoal) ===
      JSON.stringify([
        { largura: '92%', classe: 'uso-perigo' },
        { largura: '75%', classe: 'uso-alerta' },
      ]) &&
    r.pessoalVelho &&
    r.semBalaoNemLetra &&
    r.tagArrastavel &&
    r.vao === 8 &&
    Math.abs(r.centro) <= 1 &&
    r.tagNaMesmaAltura &&
    /Claude$/.test(r.dicaPrincipal[0] ?? '') &&
    JSON.stringify(r.dicaPrincipal.slice(1)) ===
      JSON.stringify(['Sessão 42% · zera em 2h10', `Semana 18% · zera ${dia} 09:00`, 'visto agora']) &&
    r.dicaPessoal.includes('visto há 2 h') &&
    r.dicaEscondida &&
    r.dicaAparece &&
    JSON.stringify(r.pessoalDicaCores) ===
      JSON.stringify(['tag-uso-linha uso-numero-perigo', 'tag-uso-linha uso-numero-alerta']) &&
    r.balaoPrincipal[0] === 'Sessão 42% · zera em 2h10' &&
    r.balaoPrincipal[1] === `Semana 18% · zera ${dia} 09:00` &&
    r.balaoPrincipal[2] === 'visto agora' &&
    r.balaoFechou &&
    r.balaoPessoal.includes('visto há 2 h') &&
    r.balaoPessoalCinza &&
    r.cotasNoPainel === 3 &&
    r.painelVazioSumiu &&
    JSON.stringify(r.cotaPrincipal.barras) === JSON.stringify(['42% uso-normal', '18% uso-normal']) &&
    JSON.stringify(r.cotaPrincipal.numeros) === JSON.stringify(['42%', '18%']) &&
    JSON.stringify(r.cotaPessoal.barras) === JSON.stringify(['92% uso-perigo', '75% uso-alerta']) &&
    JSON.stringify(r.cotaPessoal.numeros) === JSON.stringify(['92%', '75%']) &&
    r.cotaPrincipal.textos.includes('zera em 2h10') &&
    r.semOpcaoAVista
  return r
})()
