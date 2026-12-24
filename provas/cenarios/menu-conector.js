// estado: casa
// Fatia 39, T39.5 (selecionar e mudar a linha):
// 1. dois stickies e um conector A->B (reto, cheio, verde, seta no fim) por `aplicar`;
// 2. clique na linha: ela fica selecionada e o menu abre ao lado do clique, inteiro dentro da janela (Fatia 49);
// 3. troca estilo, seta, traco, cor e rotulo pelo menu: cada troca grava no documento;
// 4. cinco Ctrl+Z voltam as cinco trocas, uma por vez, na ordem inversa;
// 5. duplo clique na linha abre o menu ja no campo do rotulo e nao abre o "Novo quadro";
// 6. clique na linha (selecionada, menu aberto): Delete apaga e fecha o menu, Ctrl+Z devolve.
// Fotos: 1-menu, 2-trocado, 3-campo, 4-apagada.
;(async () => {
  const { espera } = prova
  const r = {}
  const lousa = window.lousa
  const q = (s) => document.querySelector(s)
  const ate = async (condicao, vezes = 60) => {
    for (let i = 0; i < vezes && !condicao(); i++) await espera(250)
    return !!condicao()
  }
  const atalho = async (keyCode, modifiers = []) => {
    await prova.eventos([{ type: 'keyDown', keyCode, modifiers }, { type: 'keyUp', keyCode, modifiers }])
    await espera(500)
  }
  const clicarEm = async (x, y, vezes = 1) => {
    const passos = [{ type: 'mouseMove', x, y }]
    for (let n = 1; n <= vezes; n++) {
      passos.push({ type: 'mouseDown', x, y, button: 'left', clickCount: n })
      passos.push({ type: 'mouseUp', x, y, button: 'left', clickCount: n })
    }
    await prova.eventos(passos)
    await espera(400)
  }
  const clicar = async (el) => {
    const b = el.getBoundingClientRect()
    await clicarEm(Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2))
  }
  const sticky = (id, texto, cor, x, y) => ({
    op: 'criar',
    bloco: { id, tipo: 'sticky', texto, cor, z: 0, rev: 0, origem: { de: 'usuario' }, caixa: { x, y, largura: 180, altura: 140 } },
  })
  const doc = async () => (await lousa.blocos.listar()).doc
  const linha = async () => (await doc()).conectores.find((c) => c.id === 'c_ab')
  const caminho = () => q('.react-flow__edge[data-id="c_ab"] path.react-flow__edge-path')
  // um ponto da linha fora do meio, onde mora o "+" da Fatia 53 (o caminho e SVG na escala da lousa)
  const meio = () => {
    const p = caminho()
    const m = p.getPointAtLength(p.getTotalLength() * 0.3)
    const t = m.matrixTransform(p.getScreenCTM())
    return { x: Math.round(t.x), y: Math.round(t.y) }
  }
  const menu = () => q('.menu-conector')
  const opcao = (grupo, nome) =>
    [...(menu()?.querySelectorAll(`[aria-label="${grupo}"] button`) ?? [])].find((b) => b.textContent === nome || b.title === nome)
  const resumo = (c) => c && { estilo: c.estilo, setas: c.setas, traco: c.traco, cor: c.cor, rotulo: c.rotulo ?? '' }
  const preencher = (campo, valor) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(campo, valor)
    campo.dispatchEvent(new Event('input', { bubbles: true }))
  }

  await ate(() => !!q('[data-quadro="t1"]'))
  await espera(800)

  // 1. os dois blocos e a linha
  const resp = await lousa.blocos.aplicar([
    sticky('b_a', 'A', 'amarelo', 60, 500),
    sticky('b_b', 'B', 'rosa', 460, 500),
    {
      op: 'ligar',
      conector: {
        id: 'c_ab', de: { tipo: 'bloco', id: 'b_a' }, para: { tipo: 'bloco', id: 'b_b' },
        cor: 'verde', estilo: 'reto', traco: 'cheio', setas: 'fim', origem: { de: 'usuario' },
      },
    },
  ])
  r.recusadas = resp.recusadas
  r.desenhou = await ate(() => !!caminho())
  await espera(600)
  const quadrosAntes = document.querySelectorAll('[data-quadro]').length

  // 2. clique na linha
  const m = meio()
  await clicarEm(m.x, m.y)
  r.menuAbriu = await ate(() => !!menu(), 12)
  r.selecionada = !!q('.react-flow__edge[data-id="c_ab"]')?.classList.contains('selected')
  const caixa = menu()?.getBoundingClientRect()
  r.menuNoClique = !!caixa && Math.abs(caixa.left - m.x) <= 18 && caixa.top >= 0 && caixa.bottom <= innerHeight
  await prova.foto('1-menu')

  // 3. as cinco trocas, conferindo o documento depois de cada uma
  const estados = [resumo(await linha())]
  const trocas = [['Estilo', 'Curva'], ['Começo', 'Seta'], ['Traço', 'Tracejado'], ['Cor', 'Roxo']]
  r.trocas = []
  for (const [grupo, nome] of trocas) {
    const b = opcao(grupo, nome)
    if (b) await clicar(b)
    await espera(300)
    estados.push(resumo(await linha()))
    r.trocas.push({ grupo, nome, achou: !!b, doc: estados.at(-1) })
  }
  const escrever = [...(menu()?.querySelectorAll('.conta-menu-item') ?? [])].find((b) => b.textContent.includes('Escrever'))
  if (escrever) await clicar(escrever)
  const campo = await ate(() => !!q('.menu-conector-campo'), 12) && q('.menu-conector-campo')
  if (campo) {
    preencher(campo, '  depende de  ')
    await espera(200)
    await atalho('Enter')
  }
  estados.push(resumo(await linha()))
  r.rotulo = estados.at(-1).rotulo
  r.rotuloNaTela = q('[data-conector="c_ab"]')?.textContent ?? ''
  r.menuFechouNoRotulo = !menu()
  const final = estados.at(-1)
  r.trocou =
    final.estilo === 'curvo' && final.setas === 'ambas' && final.traco === 'tracejado' && final.cor === 'roxo' &&
    final.rotulo === 'depende de'
  r.cadaTrocaGravou = estados.every((e, i) => i === 0 || JSON.stringify(e) !== JSON.stringify(estados[i - 1]))
  r.tracejadoNaTela = (caminho()?.style.strokeDasharray ?? '').length > 0
  // foto com o menu aberto de novo, ja com as trocas marcadas
  const m2 = meio()
  await clicarEm(m2.x, m2.y)
  await ate(() => !!menu(), 12)
  await prova.foto('2-trocado')
  await atalho('Escape')
  r.escFechou = !menu()

  // 4. cinco Ctrl+Z, cada um volta uma troca
  r.desfeitos = []
  for (let i = estados.length - 2; i >= 0; i--) {
    await atalho('Z', ['control'])
    const agora = resumo(await linha())
    r.desfeitos.push(JSON.stringify(agora) === JSON.stringify(estados[i]))
  }
  r.cadaCtrlZVoltouUma = r.desfeitos.length === 5 && r.desfeitos.every(Boolean)

  // 5. duplo clique: campo do rotulo, nenhum quadro novo
  await clicarEm(1100, 450) // clique no vazio da lousa tira a selecao
  const m3 = meio()
  await clicarEm(m3.x, m3.y, 2)
  r.duploAbriuCampo = await ate(() => !!q('.menu-conector-campo'), 12)
  r.campoComFoco = document.activeElement === q('.menu-conector-campo')
  await espera(800)
  r.semQuadroNovo = document.querySelectorAll('[data-quadro]').length === quadrosAntes && !q('.novo-quadro, [data-novo-quadro]')
  await prova.foto('3-campo')
  await atalho('Escape')
  r.escDoCampoFechou = !menu()

  // 6. clique na linha (fica selecionada, o menu abre) e Delete apaga direto; o menu fecha junto
  await clicarEm(m3.x, m3.y)
  r.aindaSelecionada = !!q('.react-flow__edge[data-id="c_ab"]')?.classList.contains('selected') && !!menu()
  await atalho('Delete')
  r.apagou = !(await linha())
  r.sumiuDaTela = await ate(() => !caminho(), 12)
  r.menuFechouNoDelete = !menu()
  await prova.foto('4-apagada')
  await atalho('Z', ['control'])
  r.voltou = !!(await linha())
  r.voltouNaTela = await ate(() => !!caminho(), 12)
  r.blocosIntactos = (await doc()).blocos.filter((b) => b.id === 'b_a' || b.id === 'b_b').length === 2

  r.ok =
    r.recusadas.length === 0 && r.desenhou && r.menuAbriu && r.selecionada && r.menuNoClique &&
    r.trocas.every((t) => t.achou) && r.trocou && r.cadaTrocaGravou && r.rotuloNaTela === 'depende de' &&
    r.menuFechouNoRotulo && r.tracejadoNaTela && r.escFechou && r.cadaCtrlZVoltouUma &&
    r.duploAbriuCampo && r.campoComFoco && r.semQuadroNovo && r.escDoCampoFechou &&
    r.aindaSelecionada && r.apagou && r.sumiuDaTela && r.menuFechouNoDelete && r.voltou && r.voltouNaTela && r.blocosIntactos
  return r
})()
