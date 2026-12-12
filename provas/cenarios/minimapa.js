// estado: demo
// A34: o minimapa fica translucido sem o mouse e firme com o mouse em cima; o "–" o recolhe numa
// bolinha (o mapa sai da tela, nao so some) e a escolha fica guardada; no lugar onde ele estava o
// clique chega a lousa (ou ao quadro) por baixo; a bolinha o traz de volta. Fotos: 1-translucido,
// 2-firme, 3-recolhido.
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
  const opacidade = () => Number(getComputedStyle(q('.minimapa')).opacity)
  const centro = (el) => {
    const c = el.getBoundingClientRect()
    return { x: Math.round(c.left + c.width / 2), y: Math.round(c.top + c.height / 2) }
  }
  const mover = (p) => prova.eventos([{ type: 'mouseMove', x: p.x, y: p.y }])

  // comeca sempre aberto, mesmo que outra rodada tenha deixado recolhido
  await window.lousa.preferencias.gravar('lousa.minimapaRecolhido', '0')
  await ate(() => q('.minimapa .react-flow__minimap'), 80)
  const mapa = q('.minimapa .react-flow__minimap')
  const ondeEstava = centro(mapa)

  await passo('1 translucido', async () => {
    await mover({ x: 40, y: 200 })
    await espera(400)
    r.opacidadeSemMouse = opacidade()
    r.noLugarAntes = document.elementFromPoint(ondeEstava.x, ondeEstava.y)?.closest('.react-flow__minimap') !== null
    await prova.foto('1-translucido')
  })

  await passo('2 firme', async () => {
    await mover(ondeEstava)
    await espera(400)
    r.opacidadeComMouse = opacidade()
    await prova.foto('2-firme')
  })

  await passo('3 recolher', async () => {
    q('.minimapa-recolher').click()
    await espera(400)
    r.mapaSaiu = !q('.react-flow__minimap') && !q('.minimapa')
    r.bolinha = !!q('.minimapa-bolinha')
    r.guardou = (await window.lousa.preferencias.ler()).valores['lousa.minimapaRecolhido'] ?? null
    const embaixo = document.elementFromPoint(ondeEstava.x, ondeEstava.y)
    r.embaixo = embaixo ? `${embaixo.tagName.toLowerCase()}.${String(embaixo.className).split(' ')[0]}` : null
    r.cliqueChegaPorBaixo = !!embaixo && !embaixo.closest('.minimapa, .minimapa-bolinha') && !!embaixo.closest('.react-flow')
    await mover({ x: 40, y: 200 })
    await espera(300)
    await prova.foto('3-recolhido')
  })

  await passo('4 trazer de volta', async () => {
    q('.minimapa-bolinha').click()
    await espera(400)
    r.botaoNoTopo = (() => { const b = q('.minimapa-recolher'); if (!b) return false; const c = centro(b); return b.contains(document.elementFromPoint(c.x, c.y)) })()
    r.voltou = !!q('.minimapa .react-flow__minimap') && !q('.minimapa-bolinha')
    r.guardouAberto = (await window.lousa.preferencias.ler()).valores['lousa.minimapaRecolhido'] ?? null
  })

  r.ok =
    r.erros.length === 0 &&
    r.noLugarAntes &&
    r.opacidadeSemMouse < 0.5 &&
    r.opacidadeComMouse === 1 &&
    r.mapaSaiu &&
    r.bolinha &&
    r.guardou === '1' &&
    r.cliqueChegaPorBaixo &&
    r.voltou &&
    r.botaoNoTopo &&
    r.guardouAberto === '0'
  return r
})()
