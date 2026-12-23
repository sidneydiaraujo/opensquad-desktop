// O roteiro da direita: as 17 melhorias, como testar, o que eu acho e a escolha do Sidney. E a janela do de-para.
import { demonstrar } from './cenas.js'
import { CERTEZA, DEPARA, FONTES, SITUACAO } from './depara.js'
import { LEVAS, MELHORIAS } from './melhorias.js'
import { avisar, q } from './tela.js'
const CHAVE = 'maozinha-prototipo-miro'
let escolhas = {}
try { escolhas = JSON.parse(localStorage.getItem(CHAVE)) ?? {} } catch { /* sem armazenamento: vale so nesta aba */ }
const NOMES = { quero: 'Quero', depois: 'Depois', nao: 'Não quero' }
let atual = 1; let abrir = () => {}

const item = (m) => {
  const e = escolhas[m.n]
  if (m.n !== atual) return `<li><button type="button" class="melhoria" data-n="${m.n}"><span class="num">${m.n}</span><span class="nome">${m.nome}</span>${e ? `<span class="marca ${e}">${NOMES[e]}</span>` : ''}</button></li>`
  return `<li class="aberta"><button type="button" class="melhoria" data-n="${m.n}" aria-expanded="true"><span class="num">${m.n}</span><span class="nome">${m.nome}</span></button>
    <p class="resumo">${m.resumo}</p><button type="button" class="ver" data-ver="${m.n}">Ver acontecer</button>
    <ol>${m.como.map((c) => `<li>${c}</li>`).join('')}</ol>
    <p class="parecer">${m.parecer}</p><p class="ficha-tec">${m.origem} · ${m.tam} · ${LEVAS[m.leva]}</p>
    <div class="escolha" role="group" aria-label="Sua escolha">${Object.entries(NOMES).map(([k, v]) => `<button type="button" data-escolha="${k}" aria-pressed="${e === k}">${v}</button>`).join('')}</div></li>`
}
function desenharLista() {
  q('#lista-melhorias').innerHTML = [1, 2, 3].map((l) => `<h3>${LEVAS[l]}</h3><ul>${MELHORIAS.filter((m) => m.leva === l).map(item).join('')}</ul>`).join('')
  const feitas = MELHORIAS.filter((m) => escolhas[m.n]).length
  q('#copiar-escolhas').textContent = feitas ? `Copiar minhas escolhas (${feitas} de ${MELHORIAS.length})` : 'Marque o que você quer'
  q('#copiar-escolhas').disabled = !feitas
}
export function mostrar(n) { atual = n; desenharLista(); abrir(n); q('#lista-melhorias .aberta')?.scrollIntoView({ block: 'nearest' }) }
export const textoDasEscolhas = () => 'Minhas escolhas no protótipo da lousa:\n' + Object.entries(NOMES).map(([k, v]) => [v, MELHORIAS.filter((m) => escolhas[m.n] === k)]).filter(([, ms]) => ms.length).map(([v, ms]) => `${v}: ${ms.map((m) => `${m.n} ${m.nome}`).join(', ')}`).join('\n')

function tabela() {
  const selo = (s) => `<span class="selo ${s}">${SITUACAO[s]}</span>`
  const conta = Object.keys(SITUACAO).map((s) => `${selo(s)} <b>${DEPARA.flatMap(([, l]) => l).filter((l) => l[2] === s).length}</b>`).join('')
  q('#depara .corpo').innerHTML = `<p class="contagem">${conta}</p><table><thead><tr><th>No Miro</th><th>No Mãozinha hoje</th><th>Situação</th><th>O que proponho</th></tr></thead><tbody>${DEPARA.map(([g, ls]) => `<tr class="grupo"><th colspan="4">${g}</th></tr>` + ls.map(([m, n, s, c, p, nota]) => `<tr><td>${m}<small class="${c}">${CERTEZA[c]}</small></td><td>${n}</td><td>${selo(s)}</td><td>${p ? `<button type="button" data-ir="${p}">${p}. ${MELHORIAS[p - 1].nome}</button>` : ''}${nota ? `<span>${nota}</span>` : ''}</td></tr>`).join('')).join('')}</tbody></table><p class="fontes">Fontes: ${FONTES.map(([n, u]) => `<a href="${u}" target="_blank" rel="noreferrer">${n}</a>`).join(', ')}. A ajuda do Miro recusa leitura automática; usei os trechos que a busca devolve, sem abrir as páginas inteiras nem usar o Miro.</p>`
}
export function montarRoteiro(abrirCena) {
  abrir = abrirCena; desenharLista(); tabela()
  q('#lista-melhorias').addEventListener('click', (e) => {
    const v = e.target.closest('[data-ver]'); if (v) return demonstrar(Number(v.dataset.ver))
    const c = e.target.closest('[data-escolha]')
    if (c) { const k = c.dataset.escolha; if (escolhas[atual] === k) delete escolhas[atual]; else escolhas[atual] = k; try { localStorage.setItem(CHAVE, JSON.stringify(escolhas)) } catch { /* segue so na aba */ } return desenharLista() }
    const n = e.target.closest('[data-n]'); if (n) mostrar(Number(n.dataset.n))
  })
  q('#copiar-escolhas').addEventListener('click', async () => { try { await navigator.clipboard.writeText(textoDasEscolhas()); avisar('Copiado. Cole na conversa com o Claude.') } catch { q('#texto-escolhas').value = textoDasEscolhas(); q('#manual').showModal() } })
  q('#abrir-depara').addEventListener('click', () => q('#depara').showModal())
  q('#depara').addEventListener('click', (e) => { const i = e.target.closest('[data-ir]'); if (i) { q('#depara').close(); mostrar(Number(i.dataset.ir)) } })
}
