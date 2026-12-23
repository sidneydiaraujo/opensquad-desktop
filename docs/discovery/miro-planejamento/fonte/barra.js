// A barra sobre a selecao e o menu da seta. Os botoes chamam ACOES pelo nome (data-a).
import { CORES, FORMAS } from '../../../../src/shared/blocos'
import { NOME_COR, NOME_FORMA } from '../../../../src/renderer/src/lousa/blocos/barra'
import { L, bloco, caixaDe, escolhidos, seta } from './estado.js'
import { icone, iconeForma } from './icones.js'
import { caminhoSeta, ETIQUETAS, esc, q } from './tela.js'

const b = (a, dica, dentro, classe = '') => `<button type="button" class="barra-botao ${classe}" data-a="${a}" title="${dica}" aria-label="${dica}">${dentro}</button>`
const menu = (nome, dica, dentro, corpo, classe = '') => `<span class="barra-item"><button type="button" class="barra-botao ${classe}" data-menu="${nome}" aria-expanded="${L.menu === nome}" title="${dica}" aria-label="${dica}">${dentro}</button>${L.menu === nome ? `<div class="barra-menu menu-${nome}">${corpo()}</div>` : ''}</span>`
const linha = (a, ic, nome, tecla = '', novo = true, ligado = false) => `<button type="button" data-a="${a}" class="${ligado ? 'atual' : ''}">${ic ? icone(ic, 16) : ''}<span>${nome}</span>${novo ? '<i class="novo" title="Melhoria nova"></i>' : ''}${tecla ? `<kbd>${tecla}</kbd>` : ''}</button>`
const sep = '<span class="barra-sep"></span>'
const cores = (a) => CORES.map((c) => `<button type="button" data-a="${a}:${c}" title="${NOME_COR[c]}" aria-label="${NOME_COR[c]}"><span class="barra-bolinha" style="background:var(--bloco-${c});box-shadow:inset 0 0 0 1.5px var(--bloco-contorno-${c})"></span></button>`).join('')

function daSelecao(bs) {
  const p = bs[0]
  if (bs.every((x) => x.travado)) return `<span class="barra-texto">${icone('cadeado', 16)} Travado</span>${sep}${b('travar', 'Destravar', 'Destravar', 'larga')}`
  const frame = bs.every((x) => x.tipo === 'frame')
  const forma = bs.some((x) => x.tipo === 'forma')
  const partes = []
  if (p.tipo !== 'texto') partes.push(menu('cor', 'Cor', `<span class="barra-bolinha" style="background:var(--bloco-${p.cor})"></span>`, () => cores('cor')))
  if (forma) partes.push(menu('borda', 'Cor da borda', `<span class="barra-anel" style="background:var(--bloco-contorno-${p.borda})"></span>`, () => cores('borda')), b('vazada', 'Sem fundo', icone('sem-fundo'), p.vazada ? 'ligado' : ''))
  if (!frame) partes.push(menu('virar', 'Trocar o tipo do bloco', p.tipo === 'forma' ? iconeForma(p.forma) : icone(p.tipo === 'sticky' ? 'nota' : 'texto'), () =>
    `<p>Trocar por</p><div class="fila">${linha('virar:sticky', 'nota', 'Sticky', '', true, p.tipo === 'sticky')}${linha('virar:texto', 'texto', 'Texto', '', true, p.tipo === 'texto')}</div><div class="grade">${FORMAS.map((f) => `<button type="button" data-a="virar:forma:${f}" class="${p.tipo === 'forma' && p.forma === f ? 'atual' : ''}" title="${NOME_FORMA[f]}" aria-label="${NOME_FORMA[f]}">${iconeForma(f, 28)}</button>`).join('')}</div>`, 'com-novo'))
  partes.push(b('menor', 'Letra menor', icone('letra-menor')), `<span class="barra-letra-px">${p.caber ? 'auto' : p.letra}</span>`, b('maior', 'Letra maior', icone('letra-maior')), b('negrito', 'Negrito (Ctrl+B)', '<span class="barra-negrito">B</span>', p.negrito ? 'ligado' : ''))
  if (!frame) partes.push(b('caber', 'Encolher a letra até caber', icone('caber'), `com-novo${p.caber ? ' ligado' : ''}`))
  partes.push(menu('organizar', 'Organizar e alinhar', icone('organizar'), () => `<p>Organizar o esquema pelas setas</p>${linha('org:direita', 'organizar', 'Fluxo para a direita')}${linha('org:baixo', 'org-baixo', 'Fluxo para baixo')}${linha('org:mapa', 'org-mapa', 'Mapa mental')}${linha('manter', L.manter ? 'check' : null, 'Manter organizado', '', true, L.manter)}` +
    (bs.length > 1 ? `<p>Alinhar</p><div class="fila icones">${['esquerda', 'centro', 'direita', 'cima', 'meio', 'baixo'].map((c) => `<button type="button" data-a="al:${c}" title="Alinhar: ${c}" aria-label="Alinhar: ${c}">${icone('arr-' + c)}</button>`).join('')}</div>` : ''), 'com-novo'))
  if (!frame) partes.push(menu('etiqueta', 'Etiquetas', icone('etiqueta'), () => Object.entries(ETIQUETAS).map(([e, c]) => `<button type="button" data-a="et:${e}" class="${bs.every((x) => x.etiquetas.includes(e)) ? 'atual' : ''}"><i class="cor" style="background:var(--bloco-contorno-${c})"></i><span>${e}</span></button>`).join(''), 'com-novo'))
  if (frame) partes.push(sep, b('imagem', 'Exportar como imagem', icone('imagem') + 'Imagem', 'larga com-novo'), b('apresentar', 'Apresentar os frames', icone('tela') + 'Apresentar', 'larga com-novo'))
  const grupo = p.grupo && bs.every((x) => x.grupo === p.grupo)
  partes.push(sep, b('duplicar', 'Duplicar (Ctrl+D)', icone('copia')), b('apagar', 'Apagar (Delete)', icone('lixo'), 'barra-apagar'), menu('mais', 'Mais ações', icone('mais-h'), () =>
    (bs.length > 1 || grupo ? linha(grupo ? 'soltar' : 'agrupar', 'grupo', grupo ? 'Desagrupar' : 'Agrupar', grupo ? 'Ctrl+Shift+G' : 'Ctrl+G') : '') + linha('travar', 'cadeado', 'Travar', 'Ctrl+Shift+L') + linha('pincel', 'pincel', 'Pincel de visual') + linha('copiar-estilo', 'copia', 'Copiar visual', 'Ctrl+Alt+C') + linha('colar-estilo', 'paleta', 'Colar visual', 'Ctrl+Alt+V') + (frame ? '' : linha('recolher', 'recolher', p.recolhido ? 'Mostrar o ramo' : 'Recolher o ramo')), 'com-novo'))
  return partes.join('')
}

const PONTAS = [['nenhuma', 'Nenhuma'], ['seta', 'Seta'], ['aberta', 'Seta aberta'], ['bola', 'Bolinha'], ['losango', 'Losango'], ['traco', 'Traço']]
const desenhoPonta = (p, ini) => `<svg width="30" height="14" viewBox="0 0 30 14" aria-hidden="true"><line x1="${ini ? 9 : 2}" y1="7" x2="${ini ? 28 : 21}" y2="7" stroke="currentColor" stroke-width="1.6" marker-${ini ? 'start' : 'end'}="url(#p-${p})"/></svg>`
function daSeta(s) {
  const fila = (nome, itens) => `<div class="menu-conector-grupo"><span class="menu-conector-nome">${nome}</span><div class="menu-conector-fila">${itens}</div></div>`
  const op = (campo, v, dentro, dica) => `<button type="button" class="menu-conector-opcao${s[campo] === v ? ' atual' : ''}" data-a="s:${campo}:${v}" title="${dica}" aria-label="${dica}">${dentro}</button>`
  return fila('Tipo', [['curvo', 'curva', 'Curva'], ['cotovelo', 'cotovelo', 'Cotovelo'], ['reto', 'reta', 'Reta']].map(([v, i, n]) => op('estilo', v, icone(i, 16), n)).join('')) +
    fila('Traço', [['cheio', 'Cheio'], ['tracejado', 'Tracejado'], ['pontilhado', 'Pontilhado']].map(([v, n]) => op('traco', v, n, n)).join('')) +
    fila('Começo<i class="novo"></i>', PONTAS.map(([v, n]) => op('ini', v, desenhoPonta(v, true), n)).join('')) +
    fila('Fim<i class="novo"></i>', PONTAS.map(([v, n]) => op('fim', v, desenhoPonta(v, false), n)).join('')) +
    `<div class="menu-conector-grupo"><span class="menu-conector-nome">Cor</span><div class="menu-conector-cores">${CORES.map((c) => `<button type="button" class="menu-conector-cor${s.cor === c ? ' atual' : ''}" data-a="s:cor:${c}" title="${NOME_COR[c]}" aria-label="${NOME_COR[c]}"><span class="barra-bolinha" style="background:var(--bloco-${c});box-shadow:inset 0 0 0 2px var(--bloco-contorno-${c})"></span></button>`).join('')}</div></div>` +
    `<input class="menu-conector-campo" value="${esc(s.rotulo)}" placeholder="Escrever na seta" aria-label="Texto da seta" maxlength="60">` +
    `<div class="acoes-seta"><button type="button" data-a="inverter">${icone('troca', 16)} Inverter</button><button type="button" data-a="inserir">${icone('mais', 16)} Bloco no meio</button><button type="button" data-a="apagar">${icone('lixo', 16)} Apagar</button></div>`
}

export function desenharBarras() {
  const barra = q('#barra'); const ms = q('#menu-seta')
  const bs = escolhidos()
  const visivel = bs.length > 0 && !L.arrastando && !L.editando && !L.apresentando
  barra.hidden = !visivel
  if (visivel) {
    barra.innerHTML = daSelecao(bs)
    const c = caixaDe(bs); const { x, y, z } = L.vista
    const w = barra.offsetWidth; const larg = q('#lousa').clientWidth - (document.body.classList.contains('sem-roteiro') ? 12 : 372)
    const topo = c.y * z + y - 54 - (bs.some((k) => k.tipo === 'frame') ? 26 : 0)
    barra.style.left = Math.max(76, Math.min(larg - w, (c.x + c.w / 2) * z + x - w / 2)) + 'px'
    barra.style.top = (topo < 66 ? Math.min(q('#lousa').clientHeight - 60, (c.y + c.h) * z + y + 18) : topo) + 'px'
  }
  const s = seta(L.seta)
  const aberto = !!s && !L.arrastando && !L.apresentando && !!bloco(s.de) && !!bloco(s.para)
  const digitando = aberto && ms.contains(document.activeElement) && document.activeElement.tagName === 'INPUT'
  ms.hidden = !aberto
  if (aberto && !digitando) {
    ms.innerHTML = daSeta(s)
    const { meio } = caminhoSeta(s); const { x, y, z } = L.vista
    const larg = q('#lousa').clientWidth - (document.body.classList.contains('sem-roteiro') ? 12 : 372)
    ms.style.left = Math.max(76, Math.min(larg - ms.offsetWidth, meio.x * z + x + 24)) + 'px'
    ms.style.top = Math.max(70, Math.min(q('#lousa').clientHeight - ms.offsetHeight - 16, meio.y * z + y + 24)) + 'px'
  }
}
