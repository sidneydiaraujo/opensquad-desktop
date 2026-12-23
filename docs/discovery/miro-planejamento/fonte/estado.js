// O documento do prototipo, a selecao e o Ctrl+Z. Tudo na memoria: nada aqui fala com o Maozinha de verdade.
export const L = {
  blocos: [], setas: [], sel: new Set(), seta: null, vista: { x: 0, y: 0, z: 1 }, modo: 'selecionar', ferramenta: null,
  forma: 'arredondado', editando: null, cadeia: false, manter: false, direcao: 'direita', estilo: null, pincel: false,
  menu: null, achados: null, noGrupo: null, area: null,
}
let conta = 0
export const novoId = (p = 'b') => `${p}${++conta}`
export const bloco = (id) => L.blocos.find((b) => b.id === id)
export const seta = (id) => L.setas.find((s) => s.id === id)
export const escolhidos = () => L.blocos.filter((b) => L.sel.has(b.id))
export const filhosDe = (id) => L.setas.filter((s) => s.de === id).map((s) => s.para)
export const paiDe = (id) => L.setas.find((s) => s.para === id)?.de ?? null

const LETRA = { sticky: 22, forma: 15, texto: 18, frame: 15 }
const TAMANHO = { sticky: [180, 130], forma: [180, 80], texto: [240, 40], frame: [640, 400] }
export function fazBloco(tipo, x, y, extra = {}) {
  const [w, h] = TAMANHO[tipo]
  return { id: novoId(), tipo, x, y, w, h, texto: '', cor: tipo === 'forma' ? 'azul' : tipo === 'frame' ? 'cinza' : 'amarelo', borda: 'azul', forma: 'arredondado', letra: LETRA[tipo], negrito: false, vazada: false, caber: false, travado: false, grupo: null, etiquetas: [], recolhido: false, ...extra }
}
export const fazSeta = (de, para, extra = {}) => ({ id: novoId('s'), de, para, estilo: 'curvo', traco: 'cheio', cor: 'cinza', ini: 'nenhuma', fim: 'seta', rotulo: '', ...extra })

// ---- desfazer ----
let passado = []
let futuro = []
const foto = () => JSON.stringify({ blocos: L.blocos, setas: L.setas })
const voltar = (f) => { const d = JSON.parse(f); L.blocos = d.blocos; L.setas = d.setas; L.editando = null; L.menu = null; L.sel = new Set([...L.sel].filter(bloco)); if (!seta(L.seta)) L.seta = null }
export function guardar() { const f = foto(); if (passado.at(-1) !== f) passado.push(f); futuro = [] }
export function desfazer() { const agora = foto(); while (passado.length) { const f = passado.pop(); if (f !== agora) { futuro.push(agora); voltar(f); return true } } return false }
export function refazer() { if (!futuro.length) return false; passado.push(foto()); voltar(futuro.pop()); return true }
export function zerar(blocos, setas) {
  Object.assign(L, { blocos, setas, sel: new Set(), seta: null, ferramenta: null, editando: null, cadeia: false, manter: false, direcao: 'direita', pincel: false, menu: null, achados: null, noGrupo: null })
  passado = []; futuro = []
}

// ---- contas ----
export const caixaDe = (bs) => {
  const x = Math.min(...bs.map((b) => b.x)); const y = Math.min(...bs.map((b) => b.y))
  return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y }
}
export const dentro = (f, b) => { const cx = b.x + b.w / 2; const cy = b.y + b.h / 2; return cx > f.x && cx < f.x + f.w && cy > f.y && cy < f.y + f.h }
export const bate = (a, b, folga = 0) => a.x < b.x + b.w + folga && b.x < a.x + a.w + folga && a.y < b.y + b.h + folga && b.y < a.y + a.h + folga

/** Blocos escondidos por um ramo recolhido: quem so e alcancado por dentro dele. */
export function ocultos() {
  const fora = new Set()
  const fechados = new Set(L.blocos.filter((b) => b.recolhido).map((b) => b.id))
  for (let mudou = fechados.size > 0; mudou;) {
    mudou = false
    for (const b of L.blocos) {
      if (fora.has(b.id)) continue
      const chega = L.setas.filter((s) => s.para === b.id && s.de !== b.id)
      if (chega.length && chega.every((s) => fora.has(s.de) || fechados.has(s.de))) { fora.add(b.id); mudou = true }
    }
  }
  return fora
}
export function quantosEsconde(id) {
  const vistos = new Set([id]); const fila = [id]
  for (const i of fila) for (const f of filhosDe(i)) if (!vistos.has(f)) { vistos.add(f); fila.push(f) }
  return vistos.size - 1
}
