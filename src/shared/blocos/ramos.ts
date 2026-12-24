// Ramos do esquema (Fatia 53): quem vem depois de quem pelas setas, e o que some da vista quando um bloco guarda o
// ramo dele. Guardar nao apaga nada: o documento e o que o agente le continuam inteiros. Puro.
import type { Caixa, Conector, DocumentoBlocos } from '../blocos'
import { deParaBlocos } from './conector'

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

function depoisDe(filhos: ReadonlyMap<string, string[]>, id: string): Set<string> {
  const vistos = new Set<string>()
  const fila = [id]
  for (const i of fila) {
    for (const f of filhos.get(i) ?? []) {
      if (f === id || vistos.has(f)) continue
      vistos.add(f)
      fila.push(f)
    }
  }
  return vistos
}

/**
 * Quem cada bloco recolhido esconde. Fica a vista quem tambem e alcancado por fora do ramo; e um bloco recolhido nunca
 * some por causa dele mesmo, nem num circulo de setas.
 */
export function guardadosPor(doc: Doc): Map<string, string[]> {
  const saida = new Map<string, string[]>()
  const fechados = doc.blocos.filter((b) => b.tipo !== 'frame' && b.recolhido).map((b) => b.id)
  if (fechados.length === 0) return saida
  const filhos = filhosDeCada(doc.conectores)
  const pais = new Map<string, string[]>()
  filhos.forEach((fs, de) => fs.forEach((f) => pais.set(f, [...(pais.get(f) ?? []), de])))
  const ehFechado = new Set(fechados)
  const fora = new Set<string>()
  for (const raiz of fechados) {
    if (fora.has(raiz)) continue
    const ramo = depoisDe(filhos, raiz)
    const ficam: string[] = []
    const salvar = (id: string): void => {
      if (!ramo.delete(id)) return
      ficam.push(id)
    }
    for (const id of [...ramo]) {
      const deFora = (pais.get(id) ?? []).some((p) => p !== raiz && p !== id && !ramo.has(p) && !fora.has(p) && !ehFechado.has(p) && !ficam.includes(p))
      if (deFora) salvar(id)
    }
    // o que se alcanca a partir de um que ficou tambem fica
    for (const id of ficam) if (!ehFechado.has(id)) for (const f of filhos.get(id) ?? []) salvar(f)
    for (const id of ramo) fora.add(id)
    if (ramo.size > 0) saida.set(raiz, [...ramo])
  }
  return saida
}

/** Todos os blocos fora da vista por estarem num ramo guardado. */
export function ocultos(doc: Doc): Set<string> {
  return new Set([...guardadosPor(doc).values()].flat())
}

/** Mexer num bloco recolhido leva junto o que ele guarda: ao abrir, o ramo esta onde se espera. */
export function comRamos(doc: Doc, caixas: ReadonlyArray<{ id: string; caixa: Caixa }>): Array<{ id: string; caixa: Caixa }> {
  const guardados = guardadosPor(doc)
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
