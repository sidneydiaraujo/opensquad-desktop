// Uma lousa pronta para cada melhoria, e a demonstracao que roda sozinha.
import * as A from './acoes.js'
import { L, bloco, fazBloco, fazSeta, zerar } from './estado.js'
import { abrirBusca, abrirCampoLista, apresentar, exportar, perguntarLista, procurar, slide } from './extras.js'
import { avisar, desenhar, editar, enquadrar, fecharEdicao, q } from './tela.js'
import { desenharBarras } from './barra.js'

const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const f = (texto, x, y, extra) => fazBloco('forma', x, y, { texto, ...extra })
const s = (texto, x, y, extra) => fazBloco('sticky', x, y, { texto, ...extra })
const c = (cor) => ({ cor, borda: cor })
const acha = (t) => L.blocos.find((b) => b.texto === t)
const liga = (bs, pares) => pares.map(([a, b, extra]) => fazSeta(bs[a].id, bs[b].id, extra))
const esperaTexto = async (t) => { const el = q('textarea', q('.editando')); for (let i = 1; i <= t.length; i++) { el.value = t.slice(0, i); el.dispatchEvent(new Event('input')); await espera(28) } }

function lancamento(torto = true) {
  const t = (x, y) => (torto ? [x, y] : [x, y])
  const bs = [f('Lançamento', ...t(420, 260), { ...c('roxo'), negrito: true, letra: 20 }), f('Produto', 60, 40, c('azul')), f('Marketing', 780, 470, c('laranja')), f('Suporte', 300, 520, c('verde')), f('Testes', 700, 20, c('azul')), f('Versão final', 120, 330, c('azul')), f('Página', 380, 90, c('laranja')), f('Vídeo', 960, 250, c('laranja')), f('Perguntas', 560, 400, c('verde')), f('Anúncio', 40, 560, c('laranja'))]
  return [bs, liga(bs, [[0, 1], [0, 2], [0, 3], [1, 4], [4, 5], [2, 6], [2, 7], [2, 9], [3, 8]])]
}
const LISTA = 'Assinatura mensal\n  Cadastro\n    E-mail\n    Senha\n  Pagamento\n    Cartão\n    Pix\n  Cancelamento\n    Motivo da saída\n    Aviso ao suporte'

export const CENAS = {
  1: { montar: () => lancamento(), async demo() { A.escolher(L.blocos[0].id); await A.organizarEsquema('direita'); await enquadrar(); await espera(1100); await A.organizarEsquema('baixo'); await enquadrar(); await espera(1100); await A.organizarEsquema('mapa'); await enquadrar() } },
  2: {
    montar() { const b = [f('Lançamento', 80, 200, { ...c('roxo'), negrito: true, letra: 18 })]; return [b, []] }, depois() { L.manter = true; A.escolher(L.blocos[0].id) },
    async demo(vivo) { L.manter = true; const r = L.blocos[0].id; A.filho(r); for (const [t, k] of [['Produto', 'filho'], ['Testes', 'irmao'], ['Versão final', 'subir'], ['Marketing', 'filho'], ['Página', 'irmao'], ['Vídeo', 'fim']]) { if (!vivo()) return; await espera(460); await esperaTexto(t); const id = L.editando; fecharEdicao(); if (k === 'filho') A.filho(id); if (k === 'irmao') A.irmao(id); if (k === 'subir') { L.cadeia = true; A.irmao(L.setas.find((x) => x.para === id).de) } } desenhar(); await espera(450); enquadrar() },
  },
  3: {
    montar() { const b = [fazBloco('frame', 0, 0, { texto: 'Como funciona a compra', w: 820, h: 330, letra: 20 }), f('Pedido', 50, 120, { ...c('azul'), negrito: true }), f('Cartão aprovado?', 310, 90, { ...c('amarelo'), forma: 'losango', w: 200, h: 140 }), f('Entrega', 590, 60, c('verde')), f('Avisar o cliente', 590, 210, c('vermelho')), s('Conferir o prazo', 60, 225, { w: 150, h: 80, etiquetas: ['Dúvida'] })]; return [b, [...liga(b, [[1, 2], [2, 3, { rotulo: 'sim' }], [2, 4, { rotulo: 'não', traco: 'tracejado' }]])]] },
    depois() { A.escolher(L.blocos[0].id) }, demo: () => exportar(),
  },
  4: {
    montar() { const b = [fazBloco('frame', 0, 0, { texto: 'Mapa do produto (travado)', w: 860, h: 440, cor: 'roxo', travado: true, letra: 18 }), s('Entrar', 60, 60), s('Buscar', 60, 220), s('Comprar', 260, 140), f('Banco de dados', 580, 90, { ...c('cinza'), forma: 'cilindro', h: 110 }), f('Pagamentos', 580, 270, c('verde'))]; return [b, liga(b, [[3, 4], [3, 5]])] },
    async demo() { A.escolher(...['Entrar', 'Buscar', 'Comprar'].map((t) => acha(t).id)); desenhar(); await espera(700); A.agrupar(); await espera(900); A.mudar(() => L.blocos.filter((b) => b.grupo).forEach((b) => { b.x += 60; b.y += 20 })) },
  },
  5: { montar: () => [[fazBloco('texto', 60, 40, { texto: 'Aperte uma letra e clique na lousa', letra: 28, negrito: true, w: 560 }), s('N  sticky', 60, 130), f('S  forma', 280, 155, c('azul')), fazBloco('texto', 500, 180, { texto: 'T  texto', letra: 24, w: 120 }), fazBloco('frame', 60, 340, { texto: 'F  frame', w: 280, h: 130 }), f('L  seta', 420, 365, c('verde')), f('entre dois blocos', 700, 365, c('verde'))], []], depois() { L.setas = [fazSeta(acha('L  seta').id, acha('entre dois blocos').id)] }, demo: () => q('#atalhos').showModal() },
  6: {
    montar() { const n = [['Cliente', 'Pedido'], ['Pasta', 'Arquivo'], ['Tela', 'Botão'], ['Rascunho', 'Publicado']]; const b = n.flatMap(([x, y], i) => [f(x, 60, 40 + i * 120, c('azul')), f(y, 480, 40 + i * 120, c('verde'))]); return [b, liga(b, [[0, 1, { ini: 'traco', fim: 'bola', rotulo: 'faz' }], [2, 3, { ini: 'losango', fim: 'nenhuma', rotulo: 'contém' }], [4, 5, { ini: 'nenhuma', fim: 'aberta', rotulo: 'usa', traco: 'tracejado' }], [6, 7, { rotulo: 'vira' }]])] },
    depois() { L.seta = L.setas[3].id }, async demo() { L.seta = L.setas[3].id; for (const p of ['aberta', 'bola', 'losango', 'traco', 'seta']) { A.mudarSeta({ fim: p }); await espera(550) } A.inverterSeta() },
  },
  7: { montar() { const b = [f('Pedido', 80, 160, c('azul')), f('Pagamento', 460, 160, c('verde')), f('Entrega', 840, 160, c('laranja'))]; return [b, liga(b, [[0, 1], [1, 2]])] }, demo() { A.ligar(acha('Pedido').id, acha('Pagamento').id) } },
  8: {
    montar() {
      const hoje = [fazBloco('frame', 0, 0, { texto: 'Hoje: como o agente desenha', w: 860, h: 330 }), f('Plano da semana', 40, 30, { ...c('azul'), w: 170 }), f('Pesquisar', 300, 110, { ...c('azul'), w: 150 }), f('Escrever', 480, 40, { ...c('azul'), w: 150 }), f('Revisar', 250, 230, { ...c('azul'), w: 150 }), f('Publicar', 660, 200, { ...c('azul'), w: 150 })]
      const novo = [fazBloco('frame', 0, 430, { texto: 'Proposto: título grande e Organizar', w: 920, h: 330, cor: 'verde' }), fazBloco('texto', 40, 455, { texto: 'Plano da semana', letra: 32, negrito: true, w: 420, h: 44 }), f('Pesquisar', 40, 590, { ...c('azul'), w: 150, negrito: true }), f('Escrever', 270, 590, { ...c('roxo'), w: 150, negrito: true }), f('Revisar', 500, 590, { ...c('laranja'), w: 150, negrito: true }), f('Publicar', 730, 590, { ...c('verde'), w: 150, negrito: true })]
      return [[...hoje, ...novo], [...liga(hoje, [[1, 2], [2, 3], [3, 4], [4, 5]]), ...liga(novo, [[2, 3], [3, 4], [4, 5]])]]
    },
    async demo() { const f0 = L.blocos[0]; f0.texto = 'Depois: o agente mandou organizar'; const b = L.blocos.slice(1, 6); A.mudar(() => { Object.assign(b[0], { tipo: 'texto', letra: 32, negrito: true, w: 420, h: 44 }); L.setas = L.setas.filter((x) => x.de !== b[0].id); b.slice(1).forEach((x, i) => Object.assign(x, c(['azul', 'roxo', 'laranja', 'verde'][i]), { negrito: true })) }); avisar('O agente aumentou o título e pediu para organizar.'); await espera(900); A.escolher(...b.slice(1).map((x) => x.id)); await A.organizarEsquema('direita', { semPasso: true }); const m = b.slice(1); const dx = f0.x + 40 - Math.min(...m.map((x) => x.x)); const dy = f0.y + 170 - m[0].y; m.forEach((x) => { x.x += dx; x.y += dy }); f0.w = 920; A.escolher(); desenhar() },
  },
  9: { montar: () => [[], []], vazio: 'Cole uma lista aqui com Ctrl+V', depois: () => { q('#lista textarea').value = LISTA }, async demo() { q('#lista textarea').value = LISTA; abrirCampoLista(); await espera(1500); q('#lista').close(); perguntarLista(LISTA); await espera(1200); q('#colar').hidden = true; await A.colarLista(LISTA, 'esquema', { x: 0, y: 0 }); await enquadrar() } },
  10: { montar() { const b = [s('Entrar', 40, 80), s('Escolher', 300, 40), s('Pagar', 560, 100), s('Receber', 820, 50)]; return [b, liga(b, [[0, 1], [1, 2], [2, 3]])] }, depois() { A.escolher(...L.blocos.map((b) => b.id)) }, async demo() { const passo = [['arredondado', 'azul'], ['arredondado', 'azul'], ['losango', 'amarelo'], ['elipse', 'verde']]; const bs = [...L.blocos]; for (const [i, [forma, cor]] of passo.entries()) { A.escolher(bs[i].id); A.virar('forma', forma); Object.assign(bs[i], c(cor), { h: forma === 'losango' ? 120 : 80 }); desenhar(); await espera(500) } A.escolher(bs[0].id); await A.organizarEsquema('direita'); enquadrar() } },
  11: { montar() { const b = [f('Pedido', 60, 180, c('azul')), f('Entrega', 330, 180, c('verde')), f('Avaliação', 600, 180, c('laranja'))]; return [b, liga(b, [[0, 1], [1, 2]])] }, async demo() { A.inserirNaSeta(L.setas[0].id, 'Pagamento'); await espera(600); enquadrar() } },
  12: { montar: () => [[f('Conferir se o cliente já tem cadastro e se o endereço está completo', 60, 60, { ...c('amarelo'), forma: 'losango', w: 210, h: 130 }), f('Enviar o contrato para assinatura e guardar a cópia na pasta do cliente', 360, 80, { ...c('azul'), w: 170, h: 70 }), f('Documento com as regras de troca e devolução', 620, 60, { ...c('verde'), forma: 'documento', w: 170, h: 90 })], []], depois() { A.escolher(L.blocos[0].id) }, async demo() { A.escolher(...L.blocos.map((b) => b.id)); desenhar(); await espera(800); A.pintar({ caber: true }) } },
  13: { montar: () => lancamento(), depois() { A.escolher(L.blocos[0].id); A.organizarEsquema('direita', { semPasso: true }); A.escolher(); setTimeout(() => enquadrar(), 450) }, async demo() { A.recolher(acha('Marketing').id); await espera(1100); A.recolher(acha('Produto').id); await espera(1100); A.recolher(acha('Marketing').id) } },
  14: {
    montar() { const b = [fazBloco('frame', 0, 0, { texto: '1. O problema', w: 640, h: 360, letra: 18 }), fazBloco('texto', 50, 60, { texto: 'O cliente desiste\nantes de pagar', letra: 40, negrito: true, w: 480, h: 110 }), s('4 telas até o fim', 50, 210, { w: 170, h: 100 }), fazBloco('frame', 720, 0, { texto: '2. A ideia', w: 640, h: 360, letra: 18 }), f('Carrinho', 770, 140, { ...c('azul'), h: 90 }), f('Pagar na mesma tela', 1100, 140, { ...c('verde'), h: 90, negrito: true }), fazBloco('frame', 0, 460, { texto: '3. O próximo passo', w: 640, h: 360, letra: 18 }), fazBloco('texto', 50, 530, { texto: 'Testar com 5 clientes', letra: 40, negrito: true, w: 520, h: 56 }), s('Começar na segunda', 50, 640, { cor: 'verde', w: 170, h: 110 })]; return [b, liga(b, [[4, 5]])] },
    async demo(vivo) { L.sel = new Set(); apresentar(); for (let i = 0; i < 2; i++) { await espera(1900); if (!vivo() || !L.apresentando) return; slide(1) } },
  },
  15: {
    montar() { const nomes = ['Tela inicial', 'Login', 'Banco de clientes', 'E-mail', 'Relatório', 'Senha', 'Carrinho', 'Pagamento', 'Banco emissor', 'Recibo', 'Frete', 'Estoque', 'Avisos', 'Ajuda', 'Cópia do banco', 'Painel', 'Usuários', 'Permissões']; const cs = ['azul', 'verde', 'laranja', 'roxo', 'rosa', 'cinza']; const b = nomes.map((n, i) => f(n, (i % 6) * 240, Math.floor(i / 6) * 170 + (i % 2) * 30, c(cs[i % 6]))); return [b, liga(b, [[0, 1], [1, 2], [6, 7], [7, 8], [8, 9], [12, 13], [14, 15]])] },
    async demo(vivo) { abrirBusca(); const i = q('#busca input'); for (const t of ['b', 'ba', 'ban', 'banc', 'banco']) { i.value = t; await espera(110) } procurar(); await espera(1300); if (vivo()) q('[data-anda="1"]').click(); await espera(1300); if (vivo()) q('[data-anda="1"]').click() },
  },
  16: { montar() { const b = [f('Cadastro', 40, 80, { ...c('azul'), etiquetas: ['Feito'] }), f('Pagamento', 320, 80, { ...c('azul'), etiquetas: ['Fazendo', 'Urgente'] }), f('Nota fiscal', 600, 80, { ...c('azul'), etiquetas: ['Dúvida'] }), f('Entrega', 880, 80, c('azul')), s('Qual imposto entra aqui?', 600, 230, { etiquetas: ['Dúvida'] })]; return [b, liga(b, [[0, 1], [1, 2], [2, 3], [4, 2, { traco: 'pontilhado' }]])] }, depois() { A.escolher(acha('Entrega').id) }, async demo() { A.escolher(acha('Entrega').id); L.menu = 'etiqueta'; desenharBarras(); await espera(900); A.etiquetar('Urgente'); await espera(700); L.menu = null; abrirBusca('dúvida') } },
  17: { montar: () => [[f('Modelo', 60, 160, { ...c('roxo'), negrito: true, letra: 22, h: 90 }), f('Receber', 360, 60), f('Conferir', 360, 180, c('cinza')), f('Enviar', 360, 300, c('amarelo')), f('Arquivar', 640, 120, c('verde')), f('Avisar', 640, 240, c('rosa'))], []], depois() { A.escolher(acha('Modelo').id) }, async demo() { A.escolher(acha('Modelo').id); A.copiarEstilo(true); for (const t of ['Receber', 'Conferir', 'Enviar', 'Arquivar', 'Avisar']) { await espera(450); A.mudar(() => Object.assign(acha(t), L.estilo)) } L.pincel = false; desenhar() } },
}
let vez = 0
export function abrirCena(n) {
  vez++
  if (L.apresentando) { L.apresentando = null; document.body.classList.remove('apresentando') }
  for (const i of ['#busca', '#colar', '#aviso']) q(i).hidden = true
  document.querySelectorAll('dialog[open]').forEach((d) => d.close())
  q('#busca input').value = ''
  const cena = CENAS[n]; const [bs, ss] = cena.montar()
  zerar(bs, ss); cena.depois?.()
  q('#convite').hidden = !cena.vazio; q('#convite').textContent = cena.vazio ?? ''
  if (bs.length) enquadrar(L.blocos, { ms: 0 }); desenhar()
}
export async function demonstrar(n) {
  abrirCena(n); q('#convite').hidden = true
  const minha = vez; await espera(600); if (minha === vez) await CENAS[n].demo(() => minha === vez)
}
export { bloco, editar }
