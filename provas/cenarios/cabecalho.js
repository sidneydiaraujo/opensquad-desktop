// estado: demo
// D47 e F5a: cabecalho do quadro no desenho da Proposta C: titulo grande em Bahnschrift e, embaixo, o papel e a
// pasta (~60 px de altura a 100%, antes ~31 px); botoes ⤢ e × em icone de 28 px, sem fundo; cartao arredondado
// (20 px) sem borda na cor da conta, com a aba da conta por cima. Mede a 100% de zoom (altura na tela / zoom) e
// tira a foto com o t1 ampliado. Foto: 1-cabecalho.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const r = { erros: [] }
  const zoom = () => Number(q('.react-flow__viewport').style.transform.match(/scale\(([\d.]+)\)/)?.[1])
  try {
    for (let i = 0; i < 80 && !q('[data-quadro="t1"] .xterm'); i++) await espera(250)
    const cab = q('[data-quadro="t1"] .cabecalho-quadro')
    const z = zoom()
    const css = (el) => getComputedStyle(el)
    const ampliar = q('[data-quadro="t1"] .botao-acao-ampliar')
    const fechar = q('[data-quadro="t1"] .botao-acao-fechar')
    r.medidas = {
      zoom: z,
      altura: Math.round((cab.getBoundingClientRect().height / z) * 10) / 10,
      fonte: css(cab).fontFamily,
      pasta: css(q('[data-quadro="t1"] .quadro-pasta')).fontSize,
      ampliar: { lado: `${css(ampliar).width} x ${css(ampliar).height}`, icone: !!ampliar.querySelector('svg.icone') },
      fechar: { lado: `${css(fechar).width} x ${css(fechar).height}` },
      moldura: {
        raio: css(q('[data-quadro="t1"] .quadro-obj')).borderTopLeftRadius,
        borda: css(q('[data-quadro="t1"] .quadro-obj')).borderLeftWidth,
        aba: !!q('[data-quadro="t1"] > .quadro-conta'),
      },
    }
    ampliar.click()
    await espera(3000)
    await prova.foto('1-cabecalho')
  } catch (e) {
    r.erros.push(String((e && e.stack) || e))
  }
  const m = r.medidas
  r.ok =
    r.erros.length === 0 &&
    m.altura >= 56 && m.altura <= 66 &&
    m.fonte.startsWith('Bahnschrift') &&
    m.ampliar.lado === '28px x 28px' && m.ampliar.icone && m.fechar.lado === '28px x 28px' &&
    m.moldura.raio === '20px' && m.moldura.borda === '0px' && m.moldura.aba
  return r
})()
