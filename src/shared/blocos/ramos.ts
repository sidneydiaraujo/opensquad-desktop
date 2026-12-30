// Ramos do esquema (Fatia 53): quem vem depois de quem pelas setas, e o que some da vista quando um bloco guarda o
// ramo dele. Guardar nao apaga nada: o documento e o que o agente le continuam inteiros. Puro.
import type { Caixa, Conector, DocumentoBlocos } from '../blocos'
import { deParaBlocos } from './conector'
import { dentroDoFrame } from './geometria'

export type Doc = Pick<DocumentoBlocos, 'blocos' | 'conectores'>

/** bloco -> os que vem depois dele, na ordem das setas do documento. */
export function filhosDeCada(conectores: readonly Conector[]): Map<string, string[]> {
  const filhos = new Map<string, string[]>()
  for (const c of conectores) {
    const p = deParaBlocos(c)
    if (!p) continue
    const lista = filhos.get(p.de)
    if (!lista) filhos.set(p.de, [p.para])
    else if (!lista.includes(p.para)) lista.push(p.para)
  }
  return filhos
}

/** O primeiro bloco que aponta para este. */
export function paiDe(doc: Doc, id: string): string | null {
  for (const c of doc.conectores) {
    const p = deParaBlocos(c)
    if (p?.para === id && p.de !== id) return p.de
  }
  return null
}

/** Por onde o ramo anda: as setas e, chegando num frame, o que esta dentro dele. */
interface Caminhos {
  filhos: ReadonlyMap<string, string[]>
  dentro: ReadonlyMap<string, string[]>
  caixas: ReadonlyMap<string, Caixa>
}

function caminhosDe(doc: Doc): Caminhos {
  return {
    filhos: filhosDeCada(doc.conectores),
    dentro: new Map(doc.blocos.filter((b) => b.tipo === 'frame').map((f) => [f.id, dentroDoFrame(f, doc.blocos)])),
    caixas: new Map(doc.blocos.map((b) => [b.id, b.caixa])),
  }
}

/** Tudo que se alcanca de `raiz`, sem ela, sem quem `para` barra e sem o frame em que ela mora. */
function seguir(c: Caminhos, raiz: string, para: (id: string) => boolean = () => false): Set<string> {
  const vistos = new Set<string>()
  const fila = [raiz]
  for (const i of fila) {
    for (const f of [...(c.filhos.get(i) ?? []), ...(c.dentro.get(i) ?? [])]) {
      if (f === raiz || vistos.has(f) || para(f) || c.dentro.get(f)?.includes(raiz)) continue
      vistos.add(f)
      fila.push(f)
    }
  }
  return vistos
}

/** Os que, saindo de `raiz`, voltam a ela por um circulo de setas. */
function noCirculo(c: Caminhos, raiz: string, ramo: ReadonlySet<string>): Set<string> {
  const pais = new Map<string, string[]>()
  for (const i of [raiz, ...ramo]) for (const f of [...(c.filhos.get(i) ?? []), ...(c.dentro.get(i) ?? [])]) pais.set(f, [...(pais.get(f) ?? []), i])
  const vistos = new Set<string>()
  const fila = [raiz]
  for (const i of fila) {
    for (const p of pais.get(i) ?? []) {
      if (p === raiz || vistos.has(p)) continue
      vistos.add(p)
      fila.push(p)
    }
  }
  return vistos
}

/**
 * O que o bloco guarda. `soFrente`: quando o fluxo volta ao comeco por uma seta, quem esta antes do bloco fica a vista.
 * "Antes" e pela posicao, no sentido em que o circulo e mais comprido: num circulo, so pelas setas todos vem depois de todos.
 */
function ramoDe(c: Caminhos, raiz: string, soFrente: boolean): Set<string> {
  const tudo = seguir(c, raiz)
  const minha = c.caixas.get(raiz)
  if (!soFrente || !minha) return tudo
  const circulo = noCirculo(c, raiz, tudo)
  if (circulo.size === 0) return tudo
  const caixas = [...circulo].flatMap((id) => c.caixas.get(id) ?? [])
  const vao = (de: (x: Caixa) => number): number => Math.max(de(minha), ...caixas.map(de)) - Math.min(de(minha), ...caixas.map(de))
  const meioX = (x: Caixa): number => x.x + x.largura / 2
  const meioY = (x: Caixa): number => x.y + x.altura / 2
  const deLado = vao(meioX) >= vao(meioY)
  const atras = (id: string): boolean => {
    const o = c.caixas.get(id)
    return !!o && circulo.has(id) && (deLado ? meioX(o) < minha.x : meioY(o) < minha.y)
  }
  return seguir(c, raiz, atras)
}

/** O ramo em passos: cada um e a seta mais antiga que sai do que ja esta a vista, com o bloco em que ela chega. */
function passosDe(doc: Doc, c: Caminhos, raiz: string, ramo: ReadonlySet<string>): string[][] {
  const setas = doc.conectores.flatMap((s) => deParaBlocos(s) ?? [])
  const faltam = new Set(ramo)
  const vistos = new Set([raiz])
  const passos: string[][] = []
  while (faltam.size > 0) {
    const seta = setas.find((s) => vistos.has(s.de) && faltam.has(s.para))
    // um frame aparece com o que esta dentro dele
    const passo = seta ? [seta.para, ...(c.dentro.get(seta.para) ?? []).filter((id) => faltam.has(id))] : [...faltam]
    for (const id of passo) {
      faltam.delete(id)
      vistos.add(id)
    }
    passos.push(passo)
  }
  return passos
}

const recolhidos = (doc: Doc) => doc.blocos.flatMap((b) => (b.tipo !== 'frame' && b.recolhido ? [b] : []))

/**
 * Quem cada bloco recolhido esconde (D118: tudo que vem depois dele, mesmo o que outro bloco tambem alcanca). Um
 * recolhido nunca some por causa dele mesmo; e quem esta escondido dentro de outro nao conta, so o de fora.
 */
export function guardadosPor(doc: Doc): Map<string, string[]> {
  const saida = new Map<string, string[]>()
  const fechados = recolhidos(doc)
  if (fechados.length === 0) return saida
  const c = caminhosDe(doc)
  const listas = new Map(fechados.map((b) => {
    const ramo = ramoDe(c, b.id, !!b.soFrente)
    return [b.id, b.soltos ? passosDe(doc, c, b.id, ramo).slice(b.soltos).flat() : [...ramo]]
  }))
  const escondido = (id: string): boolean => [...saida.values()].some((l) => l.includes(id))
  // a segunda volta traz de volta quem so estava escondido por um que saiu da conta
  for (const _volta of [1, 2]) {
    for (const [raiz, lista] of listas) {
      if (lista.length === 0 || saida.has(raiz) || escondido(raiz)) continue
      for (const id of lista) saida.delete(id)
      saida.set(raiz, lista)
    }
  }
  return saida
}

/** Todos os blocos fora da vista por estarem num ramo guardado. */
export function ocultos(doc: Doc): Set<string> {
  return new Set([...guardadosPor(doc).values()].flat())
}

/** So os ramos inteiros: com parte ja a vista, mover ou copiar o bloco nao leva o resto (deixaria um buraco no meio). */
export function ramosInteiros(doc: Doc): Map<string, string[]> {
  const parciais = new Set(recolhidos(doc).filter((b) => b.soltos).map((b) => b.id))
  return new Map([...guardadosPor(doc)].filter(([id]) => !parciais.has(id)))
}

/** O que o bloco esconderia agora, se fosse recolhido. */
export function esconderia(doc: Doc, id: string, soFrente: boolean): number {
  return ramoDe(caminhosDe(doc), id, soFrente).size
}

/** Quantos passos soltar para aparecer mais um bloco; null = era o ultimo, o ramo abre. */
export function proximoPasso(doc: Doc, id: string): number | null {
  const b = recolhidos(doc).find((x) => x.id === id)
  if (!b) return null
  const c = caminhosDe(doc)
  const total = passosDe(doc, c, id, ramoDe(c, id, !!b.soFrente)).length
  const antes = ocultos(doc)
  for (let soltos = (b.soltos ?? 0) + 1; soltos < total; soltos++) {
    const agora = ocultos({ ...doc, blocos: doc.blocos.map((x) => (x.id === id ? { ...b, soltos } : x)) })
    // um passo que outro ramo recolhido ainda esconde nao gasta o clique
    if ([...antes].some((x) => !agora.has(x))) return soltos
  }
  return null
}

/** Mexer num bloco recolhido leva junto o que ele guarda: ao abrir, o ramo esta onde se espera. */
export function comRamos(doc: Doc, caixas: ReadonlyArray<{ id: string; caixa: Caixa }>): Array<{ id: string; caixa: Caixa }> {
  const guardados = ramosInteiros(doc)
  const saida = new Map(caixas.map((c) => [c.id, c.caixa]))
  if (guardados.size === 0) return [...caixas]
  const porId = new Map(doc.blocos.map((b) => [b.id, b]))
  for (const { id, caixa } of caixas) {
    const antes = porId.get(id)?.caixa
    if (!antes) continue
    const [dx, dy] = [caixa.x - antes.x, caixa.y - antes.y]
    if (dx === 0 && dy === 0) continue
    for (const f of guardados.get(id) ?? []) {
      const b = porId.get(f)
      if (b && !saida.has(f)) saida.set(f, { ...b.caixa, x: b.caixa.x + dx, y: b.caixa.y + dy })
    }
  }
  return [...saida].map(([id, caixa]) => ({ id, caixa }))
}

/** Os blocos ligados a este por qualquer caminho de setas, ele inclusive. */
export function esquemaDe(doc: Doc, id: string): string[] {
  const vizinhos = new Map<string, string[]>()
  const juntar = (a: string, b: string): void => void vizinhos.set(a, [...(vizinhos.get(a) ?? []), b])
  for (const c of doc.conectores) {
    const p = deParaBlocos(c)
    if (!p) continue
    juntar(p.de, p.para)
    juntar(p.para, p.de)
  }
  const vistos = new Set([id])
  for (const i of vistos) for (const v of vizinhos.get(i) ?? []) vistos.add(v)
  return [...vistos]
}
