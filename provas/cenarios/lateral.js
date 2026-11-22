// estado: demo
// A32: "‹" no alto da lateral recolhe tudo numa faixa fina e a lousa ganha a largura; "›" reabre com
// a arvore como estava (pasta aberta continua aberta); "⏱" reabre ja no Historico; o Ctrl+K
// "lateral" alterna; a escolha fica guardada. Fotos: 1-aberta, 2-recolhida.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const r = { erros: [] }
  const ate = async (condicao, vezes) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return condicao()
  }
  const passo = async (nome, corpo) => {
    try {
      await corpo()
    } catch (e) {
      r.erros.push(`${nome}: ${String((e && e.stack) || e)}`)
    }
  }
  const largura = (s) => q(s)?.getBoundingClientRect().width ?? 0
  const visivel = (el) => !!el && el.offsetParent !== null
  const pastasVisiveis = () => visivel(q('aside.explorador[aria-label="Pastas"]'))

  await ate(() => q('.arvore-raiz'), 80)

  await passo('1 recolher', async () => {
    // abre a pasta "docs" para conferir que ela continua aberta depois
    const docs = [...document.querySelectorAll('.arvore-linha')].find((l) => l.textContent.trim().endsWith('docs'))
    if (docs?.getAttribute('aria-expanded') !== 'true') docs?.click()
    await espera(400)
    r.docsAberta = docs?.getAttribute('aria-expanded') === 'true'
    r.lousaAntes = largura('.area-lousa')
    await prova.foto('1-aberta')
    q('.lateral-recolher').click()
    await espera(500)
    r.faixaAparece = visivel(q('.lateral-recolhida'))
    r.pastasSomem = !pastasVisiveis()
    r.larguraDaFaixa = largura('.lateral-recolhida')
    r.lousaDepois = largura('.area-lousa')
    r.lousaGanhou = r.lousaDepois - r.lousaAntes
    r.guardou = localStorage.getItem('lousa.lateralRecolhida')
    await prova.foto('2-recolhida')
  })

  await passo('2 reabrir', async () => {
    q('.lateral-abrir').click()
    await espera(400)
    r.reabriu = pastasVisiveis() && !q('.lateral-recolhida')
    const docs = [...document.querySelectorAll('.arvore-linha')].find((l) => l.textContent.trim().endsWith('docs'))
    r.docsContinuaAberta = docs?.getAttribute('aria-expanded') === 'true'
    r.lousaVoltou = Math.abs(largura('.area-lousa') - r.lousaAntes) < 2
  })

  await passo('3 historico pela faixa', async () => {
    q('.lateral-recolher').click()
    await espera(300)
    q('.lateral-atalho[aria-label="Mostrar o histórico"]').click()
    await espera(400)
    r.abriuNoHistorico = q('.aba-lateral-ativa')?.textContent === 'Histórico' && !q('.lateral-recolhida')
    // volta para Pastas
    ;[...document.querySelectorAll('.aba-lateral')].find((b) => b.textContent === 'Pastas')?.click()
    await espera(200)
  })

  await passo('4 ctrl+k', async () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))
    await ate(() => q('.paleta input'), 20)
    const entrada = q('.paleta input')
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(entrada, 'lateral')
    entrada.dispatchEvent(new Event('input', { bubbles: true }))
    await ate(() => [...document.querySelectorAll('.paleta [role="option"], .paleta li')].some((i) => i.textContent.includes('Recolher ou mostrar')), 20)
    entrada.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await espera(400)
    r.ctrlKRecolheu = visivel(q('.lateral-recolhida'))
    // deixa como o usuario achou
    q('.lateral-abrir')?.click()
    await espera(200)
    r.guardouAberta = localStorage.getItem('lousa.lateralRecolhida')
  })

  r.ok =
    r.erros.length === 0 &&
    r.docsAberta &&
    r.faixaAparece &&
    r.pastasSomem &&
    r.lousaGanhou > 150 &&
    r.guardou === '1' &&
    r.reabriu &&
    r.docsContinuaAberta &&
    r.lousaVoltou &&
    r.abriuNoHistorico &&
    r.ctrlKRecolheu &&
    r.guardouAberta === '0'
  return r
})()
