// Fase 2 da prova `preferencias` (Fatia 46): o app foi morto a forca na fase 1 e abriu de novo na mesma pasta de
// dados. O roteiro da fase 1 chega em `prova.dados.fase1`. Confere que o anel segue em "Sempre", que o arquivo
// existia ao abrir (nada de migrar de novo) e que o Salvar abre dizendo "Tudo salvo". Foto: 2-reaberto.
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const r = { erros: [], fase1: prova.dados.fase1 ?? null }
  const ate = async (condicao, vezes) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(100)
    return !!condicao()
  }
  const passo = async (nome, corpo) => {
    try {
      await corpo()
    } catch (e) {
      r.erros.push(`${nome}: ${String((e && e.stack) || e)}`)
    }
  }

  await ate(() => q('.topo-engrenagem'), 300)
  await espera(800)

  await passo('1 o que o main guardou', async () => {
    const lido = await window.lousa.preferencias.ler()
    r.arquivoExistia = lido.existe === true
    r.noMain = JSON.parse(lido.valores['lousa.contexto'] ?? 'null')?.mostrar ?? null
  })

  await passo('2 o anel segue em Sempre nos Ajustes', async () => {
    q('.topo-engrenagem').click()
    await ate(() => q('.config-janela'), 40)
    ;[...document.querySelectorAll('.config-item')].find((b) => b.textContent.includes('Agentes'))?.click()
    await ate(() => q('[aria-label="Mostrar o anel"]'), 40)
    const radios = [...document.querySelectorAll('[aria-label="Mostrar o anel"] [role="radio"]')]
    r.marcadoNaTela = radios.filter((b) => b.getAttribute('aria-checked') === 'true').map((b) => b.textContent).join()
    r.estadoDoRodape = q('.config-rodape-estado')?.textContent ?? null
    await prova.foto('2-reaberto')
    q('.config-fechar')?.click()
  })

  r.ok =
    r.erros.length === 0 &&
    r.fase1?.ok === true &&
    r.arquivoExistia && r.noMain === 'sempre' &&
    r.marcadoNaTela === 'Sempre' && r.estadoDoRodape === 'Tudo salvo'
  return r
})()
