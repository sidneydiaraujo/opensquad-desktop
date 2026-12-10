// estado: atualizar
// D69: um instalador de mentira da 9.9.9 esta pronto na pasta de atualizacao. Com um programa rodando
// no t1 (ping), o Mãozinha so avisa na barra de cima e nao instala; quando o programa termina (e o
// PC e dado como parado na prova), ele "instala": anota o instalador e os argumentos em
// <saida>/instalou.json em vez de chamar o exe e fechar. Fotos: 1-aviso, 2-cartao (F16).
;(async () => {
  const { espera } = prova
  const q = (s) => document.querySelector(s)
  const r = { erros: [] }
  const texto = (id) =>
    [...document.querySelectorAll(`[data-quadro="${id}"] .xterm-rows > div`)].map((d) => d.textContent.replace(/\s+$/, '')).join('\n')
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
  const MARCA = 'INST' + 'ALOU='
  const instalou = async () => {
    await window.lousa.terminais.escrever('t2', "cls; Write-Output ('INST' + 'ALOU=' + (Test-Path ..\\instalou.json))\r")
    await ate(() => texto('t2').includes(MARCA), 20)
    const linha = texto('t2').split('\n').find((l) => l.startsWith(MARCA)) ?? ''
    return linha.endsWith('True')
  }

  await ate(() => /PS .*>/.test(texto('t1')) && /PS .*>/.test(texto('t2')), 120)

  await passo('1 ocupado so avisa', async () => {
    // ~40 s de programa rodando no t1; so depois o app da prova comeca a conferir (pode-conferir)
    await window.lousa.terminais.escrever('t1', 'ping -n 41 127.0.0.1 > $null\r')
    await espera(1500)
    await window.lousa.terminais.escrever('t2', "cls; New-Item -ItemType File ..\\pode-conferir | Out-Null\r")
    r.avisou = !!(await ate(() => q('.topo-atualizacao'), 120))
    r.textoDoAviso = q('.topo-atualizacao')?.textContent ?? null
    await espera(3500)
    r.naoInstalouOcupado = !(await instalou())
    await prova.foto('1-aviso')
    // F16 (foto atualizacao.png): o clique no icone abre o cartao com "Depois" e "Reiniciar e atualizar"
    q('.topo-atualizacao button')?.click()
    r.cartao = await ate(() => !!q('.aviso-atualizacao'), 12)
    r.botoesDoCartao = [...document.querySelectorAll('.aviso-atualizacao button')].map((b) => b.textContent.trim())
    await prova.foto('2-cartao')
    q('.aviso-atualizacao button')?.click()
  })

  await passo('2 parado instala', async () => {
    // o ping acaba; a proxima passada instala
    await ate(() => /PS .*>\s*$/.test(texto('t1').trimEnd()) && !texto('t1').trimEnd().endsWith('$null'), 120)
    let ok = false
    for (let i = 0; i < 20 && !ok; i++) {
      await espera(2500)
      ok = await instalou()
    }
    r.instalouParado = ok
    await window.lousa.terminais.escrever('t2', "cls; Write-Output ('ARGS=' + (Get-Content ..\\instalou.json -Raw))\r")
    await ate(() => texto('t2').includes('ARGS={'), 20)
    // o caminho da rodada e longo (mais ainda numa copia de trabalho) e o terminal quebra a linha: junta antes
    const corrido = texto('t2').replace(/\n/g, '')
    r.anotado = corrido.includes('ARGS=') ? corrido.slice(corrido.indexOf('ARGS=')) : ''
  })

  r.ok =
    r.erros.length === 0 &&
    r.avisou &&
    r.cartao &&
    /9\.9\.9 pronta/.test(r.textoDoAviso ?? '') &&
    r.naoInstalouOcupado &&
    r.instalouParado &&
    /Maozinha Setup 9\.9\.9\.exe/.test(r.anotado ?? '') &&
    /\/S/.test(r.anotado ?? '')
  return r
})()
