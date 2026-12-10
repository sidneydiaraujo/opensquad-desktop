// estado: compartilhado
// D68: repositorio compartilhado da conta Pessoal, com um servidor git --bare na pasta da rodada.
// Ao abrir, o Mãozinha baixa sozinho a novidade do servidor (skills/nova.md aparece na arvore da
// secao "Compartilhado · Pessoal"). Um arquivo novo na copia vira "Enviar (1)"; o clique, a frase
// e Enviar sobem o commit para o servidor. Atualizar fala com o servidor de novo. No cartao da
// Principal, endereco com token e recusado e servidor fora do ar mostra "Sem conexão". A pasta
// compartilhada recusa quadro de outra conta. Fotos: 1-secao, 2-enviar, 3-enviado, 4-cartao.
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
  const r = { erros: [] }
  const texto = (id) =>
    [...document.querySelectorAll(`[data-quadro="${id}"] .xterm-rows > div`)].map((d) => d.textContent.replace(/\s+$/, '')).join('\n')
  const ate = async (condicao, vezes) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return condicao()
  }
  const digitar = (el, valor) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, valor)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const passo = async (nome, corpo) => {
    try {
      await corpo()
    } catch (e) {
      r.erros.push(`${nome}: ${String((e && e.stack) || e)}`)
    }
  }
  const secao = () => q('[data-compartilhado-secao="pessoal"]')
  const estadoTexto = () => secao()?.querySelector('.compartilhado-estado')?.textContent ?? ''
  const botao = (rotulo) => [...(secao()?.querySelectorAll('.compartilhado-topo button') ?? [])].find((b) => b.textContent.startsWith(rotulo))
  const nomesNaArvore = () => [...(secao()?.querySelectorAll('.arvore-nome') ?? [])].map((n) => n.textContent)
  const pasta = (await window.lousa.perfis.listar()).find((p) => p.id === 'pessoal').compartilhado.pasta
  const servidor = `${pasta}\\..\\..\\compartilhado-servidor.git`

  await ate(() => /PS .*>/.test(texto('t1')), 120)

  await passo('1 secao e download ao abrir', async () => {
    await ate(() => secao(), 40)
    r.titulo = secao()?.querySelector('.compartilhado-titulo')?.textContent ?? null
    r.baixouAoAbrir = await ate(() => /^Atualizado/.test(estadoTexto()), 80)
    r.estadoAoAbrir = estadoTexto()
    // a raiz da copia abre na arvore: a skill nova veio do servidor
    const raiz = secao().querySelector('.arvore-raiz')
    if (raiz.getAttribute('aria-expanded') !== 'true') raiz.click()
    await ate(() => nomesNaArvore().includes('skills'), 40)
    ;[...secao().querySelectorAll('.arvore-linha')].find((l) => l.textContent.includes('skills'))?.click()
    r.skillNova = await ate(() => nomesNaArvore().includes('nova.md'), 40)
    r.enviarDesligado = botao('Enviar')?.disabled ?? null
    await prova.foto('1-secao')
  })

  await passo('2 alteracao e enviar', async () => {
    await window.lousa.terminais.escrever('t1', `cls; Set-Content -LiteralPath '${pasta}\\anotacoes.md' -Value 'oi'\r`)
    await espera(800)
    // a tela le de novo ao voltar para a janela; aqui pede direto (sem rede)
    await window.lousa.compartilhado.ler('pessoal')
    r.contouAlteracao = await ate(() => botao('Enviar')?.textContent === 'Enviar (1)', 40)
    r.estadoComAlteracao = estadoTexto()
    botao('Enviar').click()
    await ate(() => secao().querySelector('.compartilhado-enviar input'), 20)
    r.listaDoEnvio = [...secao().querySelectorAll('.compartilhado-arquivos li')].map((l) => l.textContent)
    digitar(secao().querySelector('.compartilhado-enviar input'), 'docs: anotações do time')
    await espera(150)
    await prova.foto('2-enviar')
    ;[...secao().querySelectorAll('.compartilhado-enviar button')].find((b) => b.textContent === 'Enviar').click()
    r.fechouOPainel = await ate(() => !secao().querySelector('.compartilhado-enviar'), 60)
    r.estadoDepoisDoEnvio = estadoTexto()
    r.enviarVoltouADesligar = botao('Enviar')?.disabled ?? null
    const marca = 'SER' + 'VIDOR='
    await window.lousa.terminais.escrever('t1', `cls; Write-Output ('SER' + 'VIDOR=' + (git --git-dir='${servidor}' log -1 --format=%s main))\r`)
    await ate(() => texto('t1').includes(marca + 'docs'), 40)
    r.noServidor = texto('t1').split('\n').find((l) => l.startsWith(marca)) ?? null
    await prova.foto('3-enviado')
  })

  await passo('3 atualizar pelo botao', async () => {
    botao('Atualizar').click()
    await ate(() => estadoTexto() === 'Falando com o servidor…', 8)
    r.atualizouNoClique = await ate(() => /^Atualizado agora/.test(estadoTexto()), 60)
  })

  await passo('4 cartao da conta', async () => {
    await abrirAjustes('Contas')
    await ate(() => q('.config-conta-editar'), 120)
    // F9b: Git e repositorio compartilhado ficam no "Editar" de cada conta
    for (const b of document.querySelectorAll('.config-conta-editar[aria-expanded="false"]')) b.click()
    await ate(() => q('.config-janela [data-compartilhado="principal"]'), 120)
    r.pessoalLigado = q('.config-janela [data-compartilhado="pessoal"] summary')?.textContent ?? null
    const s = q('.config-janela [data-compartilhado="principal"]')
    s.open = true
    const entrada = s.querySelector('.git-campo input')
    const ligar = () => [...s.querySelectorAll('.cartao-acoes button')].find((b) => b.textContent.startsWith('Ligar'))
    digitar(entrada, 'https://org:token123@dev.azure.com/org/p/_git/r')
    await espera(100)
    ligar().click()
    await ate(() => s.querySelector('.erro'), 20)
    r.erroToken = s.querySelector('.erro')?.textContent ?? null
    digitar(entrada, 'https://127.0.0.1:9/time/conhecimento.git')
    await espera(100)
    ligar().click()
    await ate(() => /VPN/.test(s.querySelector('.erro')?.textContent ?? ''), 120)
    r.erroSemConexao = s.querySelector('.erro')?.textContent ?? null
    r.principalSegueSemRepo = !(await window.lousa.perfis.listar()).find((p) => p.id === 'principal').compartilhado
    await prova.foto('4-cartao')
    await fecharAjustes()
  })

  await passo('5 so a conta dona abre quadro na pasta', async () => {
    r.outraContaRecusada = await window.lousa.quadros
      .criar('rc', 'terminal', 'principal')
      .then(() => 'criou')
      .catch((e) => String(e.message ?? e))
  })

  r.ok =
    r.erros.length === 0 &&
    r.baixouAoAbrir &&
    r.skillNova &&
    r.enviarDesligado === true &&
    r.contouAlteracao &&
    r.fechouOPainel &&
    r.enviarVoltouADesligar === true &&
    /SERVIDOR=docs: anota.+ do time/.test(r.noServidor ?? '') &&
    r.atualizouNoClique &&
    /token/.test(r.erroToken ?? '') &&
    /VPN/.test(r.erroSemConexao ?? '') &&
    r.principalSegueSemRepo &&
    /outra conta/.test(r.outraContaRecusada)
  return r
})()
