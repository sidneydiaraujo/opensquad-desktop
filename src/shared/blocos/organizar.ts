// "Organizar o esquema" (Fatia 53): recebe caixas e setas, devolve onde cada caixa fica. Puro, sem biblioteca (Sugiyama
// simples): 1. separa os grupos ligados; 2. camadas pelo caminho mais longo (setas que voltam nao contam); 3. ordem
// dentro da camada pela media dos vizinhos; 4. posicao que centra pai e filhos sem encostar um bloco no outro.
export type Direcao = 'direita' | 'baixo' | 'mapa'
export const DIRECOES: readonly Direcao[] = ['direita', 'baixo', 'mapa']

export interface NoEsquema {
  id: string
  largura: number
  altura: number
}
export interface ArestaEsquema {
  id: string
  de: string
  para: string
}
interface XY {
  x: number
  y: number
}
export interface Organizado {
  /** Canto de cima a esquerda de cada bloco, a partir de 0,0. */
  lugar: Map<string, XY>
  /** Por onde a seta comprida desvia dos blocos do meio. */
  passa: Map<string, XY>
}

/** `a` = medida ao longo do fluxo, `b` = medida atravessada. */
interface Medida {
  id: string
  a: number
  b: number
}
interface NoCamada extends Medida {
  cima: NoCamada[]
  baixo: NoCamada[]
  /** Centro atravessado. */
  c: number
  /** Posicao na camada. */
  i: number
  /** Passagem de uma seta comprida, nao um bloco. */
  camada?: number
}
interface AB {
  a: number
  b: number
}
type Arranjo = { lugar: Map<string, AB>; passa: Map<string, AB> }

const media = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length
const pegar = <T>(m: ReadonlyMap<string, T>, id: string): T => m.get(id) as T

function gruposLigados(nos: Medida[], arestas: ArestaEsquema[]): Medida[][] {
  const viz = new Map<string, string[]>(nos.map((n) => [n.id, []]))
  for (const a of arestas) {
    pegar(viz, a.de).push(a.para)
    pegar(viz, a.para).push(a.de)
  }
  const vistos = new Set<string>()
  const grupos: Medida[][] = []
  for (const n of nos) {
    if (vistos.has(n.id)) continue
    const ids = new Set([n.id])
    for (const i of ids) for (const v of pegar(viz, i)) ids.add(v)
    ids.forEach((i) => vistos.add(i))
    grupos.push(nos.filter((x) => ids.has(x.id)))
  }
  return grupos
}

/** Vira as setas que fecham ciclo, para o esquema ter comeco e fim. Com pilha propria: corrente longa nao estoura. */
function semCiclo(nos: Medida[], arestas: ArestaEsquema[]): ArestaEsquema[] {
  const sai = new Map<string, ArestaEsquema[]>(nos.map((n) => [n.id, []]))
  const recebe = new Set(arestas.map((a) => a.para))
  arestas.forEach((a) => pegar(sai, a.de).push(a))
  const estado = new Map<string, 'indo' | 'pronto'>()
  const viradas = new Set<ArestaEsquema>()
  const visitar = (raiz: string): void => {
    const pilha = [{ id: raiz, k: 0 }]
    estado.set(raiz, 'indo')
    while (pilha.length > 0) {
      const topo = pilha[pilha.length - 1]!
      const a = pegar(sai, topo.id)[topo.k++]
      if (!a) {
        estado.set(topo.id, 'pronto')
        pilha.pop()
      } else if (estado.get(a.para) === 'indo') viradas.add(a)
      else if (!estado.has(a.para)) {
        estado.set(a.para, 'indo')
        pilha.push({ id: a.para, k: 0 })
      }
    }
  }
  const ordem = [...nos].sort((a, b) => Number(recebe.has(a.id)) - Number(recebe.has(b.id)))
  for (const n of ordem) if (!estado.has(n.id)) visitar(n.id)
  return arestas.map((a) => (viradas.has(a) ? { id: a.id, de: a.para, para: a.de } : a))
}

function nivelDeCada(nos: Medida[], arestas: ArestaEsquema[]): Map<string, number> {
  const nivel = new Map(nos.map((n) => [n.id, 0]))
  const falta = new Map(nos.map((n) => [n.id, 0]))
  const sai = new Map<string, string[]>(nos.map((n) => [n.id, []]))
  for (const a of arestas) {
    falta.set(a.para, pegar(falta, a.para) + 1)
    pegar(sai, a.de).push(a.para)
  }
  const raizes = nos.filter((n) => falta.get(n.id) === 0).map((n) => n.id)
  const fila = [...raizes]
  for (const id of fila) {
    for (const para of pegar(sai, id)) {
      nivel.set(para, Math.max(pegar(nivel, para), pegar(nivel, id) + 1))
      falta.set(para, pegar(falta, para) - 1)
      if (falta.get(para) === 0) fila.push(para)
    }
  }
  // quem so tem saida encosta no filho mais proximo, em vez de ficar longe no comeco
  for (const id of raizes) {
    const filhos = pegar(sai, id).map((f) => pegar(nivel, f))
    if (filhos.length > 0) nivel.set(id, Math.min(...filhos) - 1)
  }
  return nivel
}

/** Centros mais perto do desejado, na ordem dada e com a distancia minima (regressao isotonica). */
function encaixar(itens: NoCamada[], desejo: number[], vao: number): number[] {
  let soma = 0
  const desloc = itens.map((it, i) => {
    const antes = itens[i - 1]
    if (antes) soma += (antes.b + it.b) / 2 + (it.camada !== undefined && antes.camada !== undefined ? 12 : vao)
    return soma
  })
  const juntos: Array<{ v: number; n: number }> = []
  itens.forEach((_, i) => {
    let b = { v: desejo[i]! - desloc[i]!, n: 1 }
    while (juntos.length > 0 && juntos[juntos.length - 1]!.v > b.v) {
      const a = juntos.pop()!
      b = { v: (a.v * a.n + b.v * b.n) / (a.n + b.n), n: a.n + b.n }
    }
    juntos.push(b)
  })
  return juntos.flatMap((b) => Array<number>(b.n).fill(b.v)).map((v, i) => v + desloc[i]!)
}

function cruzamentos(camadas: NoCamada[][]): number {
  let total = 0
  for (const c of camadas) {
    const l = c.flatMap((n) => n.baixo.map((m) => [n.i, m.i] as const))
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if ((l[i]![0] - l[j]![0]) * (l[i]![1] - l[j]![1]) < 0) total++
  }
  return total
}

/** Desce e sobe pelas camadas pondo cada no perto dos vizinhos; guarda a ordem com menos setas cruzadas. */
function descruzar(camadas: NoCamada[][]): void {
  const numerar = (): void => camadas.forEach((c) => c.forEach((n, i) => (n.i = i)))
  numerar()
  let melhor = { n: cruzamentos(camadas), ordem: camadas.map((c) => [...c]) }
  for (let vez = 0; vez < 12 && melhor.n > 0; vez++) {
    const desce = vez % 2 === 0
    for (const c of desce ? camadas : [...camadas].reverse()) {
      const peso = new Map(c.map((n) => {
        const w = desce ? n.cima : n.baixo
        return [n, w.length > 0 ? media(w.map((x) => x.i)) : n.i] as const
      }))
      c.sort((x, y) => peso.get(x)! - peso.get(y)! || x.i - y.i)
      c.forEach((n, i) => (n.i = i))
    }
    const n = cruzamentos(camadas)
    if (n < melhor.n) melhor = { n, ordem: camadas.map((c) => [...c]) }
  }
  camadas.forEach((c, k) => c.splice(0, c.length, ...melhor.ordem[k]!))
  numerar()
}

function centrar(camadas: NoCamada[][], vao: number): void {
  const posicionar = (c: NoCamada[], desejo: number[]): void => encaixar(c, desejo, vao).forEach((v, i) => (c[i]!.c = v))
  camadas.forEach((c) => posicionar(c, c.map(() => 0)))
  for (let vez = 0; vez < 24; vez++) {
    const desce = vez % 2 === 0
    for (const c of desce ? camadas : [...camadas].reverse()) {
      posicionar(c, c.map((n) => {
        const w = desce ? n.cima : n.baixo
        return w.length > 0 ? media(w.map((x) => x.c)) : n.c
      }))
    }
  }
}

/** Um grupo ligado, em camadas. */
function emCamadas(nos: Medida[], cruas: ArestaEsquema[], vaoCamada: number, vao: number): Arranjo {
  const arestas = semCiclo(nos, cruas)
  const nivel = nivelDeCada(nos, arestas)
  const total = Math.max(...nivel.values()) + 1
  const camadas: NoCamada[][] = Array.from({ length: total }, () => [])
  const novo = (m: Medida, k: number, camada?: number): NoCamada => {
    const n: NoCamada = { ...m, cima: [], baixo: [], c: 0, i: 0, ...(camada === undefined ? {} : { camada }) }
    camadas[k]!.push(n)
    return n
  }
  const mapa = new Map(nos.map((n) => [n.id, novo(n, pegar(nivel, n.id))]))
  const ligar = (x: NoCamada, y: NoCamada): void => {
    x.baixo.push(y)
    y.cima.push(x)
  }
  const passagens = new Map<string, NoCamada[]>() // seta comprida -> por onde ela cruza as camadas do meio
  for (const e of arestas) {
    let antes = pegar(mapa, e.de)
    const meio: NoCamada[] = []
    for (let k = pegar(nivel, e.de) + 1; k < pegar(nivel, e.para); k++) {
      const p = novo({ id: `${e.id}#${k}`, a: 1, b: 26 }, k, k)
      meio.push(p)
      ligar(antes, p)
      antes = p
    }
    if (meio.length > 0) passagens.set(e.id, meio)
    ligar(antes, pegar(mapa, e.para))
  }
  descruzar(camadas)
  centrar(camadas, vao)
  let ao = 0
  const centro = camadas.map((c) => {
    const t = Math.max(...c.map((n) => n.a))
    const aqui = ao + t / 2
    ao += t + vaoCamada
    return aqui
  })
  const lugar = new Map<string, AB>()
  camadas.forEach((c, k) => c.forEach((n) => n.camada === undefined && lugar.set(n.id, { a: centro[k]!, b: n.c })))
  const passa = new Map([...passagens].map(([id, ps]) => {
    const p = ps[Math.floor((ps.length - 1) / 2)]!
    return [id, { a: centro[p.camada!]!, b: p.c }]
  }))
  return { lugar, passa }
}

/** Distancia ate a raiz (sem olhar o sentido) e o ramo de cada bloco: a raiz fica sozinha no comeco dos dois lados. */
function ramosDa(raiz: string, arestas: ArestaEsquema[]): { longe: Map<string, number>; ramo: Map<string, string> } {
  const longe = new Map([[raiz, 0]])
  const ramo = new Map<string, string>()
  const fila = [raiz]
  for (const aqui of fila) {
    for (const a of arestas) {
      const v = a.de === aqui ? a.para : a.para === aqui ? a.de : null
      if (v === null || longe.has(v)) continue
      longe.set(v, pegar(longe, aqui) + 1)
      ramo.set(v, ramo.get(aqui) ?? v)
      fila.push(v)
    }
  }
  return { longe, ramo }
}

/** A raiz do mapa: quem menos recebe seta e, no empate, quem alcanca mais blocos. */
function raizDo(nos: Medida[], arestas: ArestaEsquema[]): Medida {
  const alcanca = (id: string): number => {
    const vistos = new Set([id])
    for (const i of vistos) for (const a of arestas) if (a.de === i) vistos.add(a.para)
    return vistos.size
  }
  const recebe = nos.map((n) => ({ n, e: arestas.filter((a) => a.para === n.id).length }))
  const menos = Math.min(...recebe.map((r) => r.e))
  return recebe.filter((r) => r.e === menos).map((r) => ({ n: r.n, q: alcanca(r.n.id) })).sort((x, y) => y.q - x.q)[0]!.n
}

/** Mapa mental: a raiz no meio, metade dos ramos para cada lado. */
function dosDoisLados(nos: Medida[], arestas: ArestaEsquema[], vaoCamada: number, vao: number): Arranjo {
  const raiz = raizDo(nos, arestas)
  const { longe, ramo } = ramosDa(raiz.id, arestas)
  const quantos = new Map<string, number>()
  ramo.forEach((r) => quantos.set(r, (quantos.get(r) ?? 0) + 1))
  const naDireita = new Set<string>()
  let direita = 0
  quantos.forEach((q, r) => {
    if (direita + q / 2 > ramo.size / 2) return
    naDireita.add(r)
    direita += q
  })
  const saida: Arranjo = { lugar: new Map(), passa: new Map() }
  for (const lado of [1, -1]) {
    const ids = new Set([raiz.id, ...[...ramo].filter(([, r]) => naDireita.has(r) === (lado === 1)).map(([id]) => id)])
    const paraFora = arestas
      .filter((a) => ids.has(a.de) && ids.has(a.para) && longe.get(a.de) !== longe.get(a.para))
      .map((a) => (pegar(longe, a.de) < pegar(longe, a.para) ? a : { id: a.id, de: a.para, para: a.de }))
    const r = emCamadas(nos.filter((n) => ids.has(n.id)), paraFora, vaoCamada, vao)
    const o = pegar(r.lugar, raiz.id)
    const virar = (p: AB): AB => ({ a: lado * (p.a - o.a), b: p.b - o.b })
    r.lugar.forEach((p, id) => saida.lugar.set(id, virar(p)))
    r.passa.forEach((p, id) => saida.passa.set(id, virar(p)))
  }
  return saida
}

export function organizar(
  nos: readonly NoEsquema[],
  arestas: readonly ArestaEsquema[],
  { direcao = 'direita', vaoCamada = 90, vao = 32 }: { direcao?: Direcao; vaoCamada?: number; vao?: number } = {},
): Organizado {
  const tam = new Map(nos.map((n) => [n.id, n]))
  const validas = arestas.filter((a) => a.de !== a.para && tam.has(a.de) && tam.has(a.para))
  const deitado = direcao !== 'baixo'
  const medidas = nos.map((n): Medida => (deitado ? { id: n.id, a: n.largura, b: n.altura } : { id: n.id, a: n.altura, b: n.largura }))
  const saida: Organizado = { lugar: new Map(), passa: new Map() }
  let desce = 0
  for (const grupo of gruposLigados(medidas, validas)) {
    const ids = new Set(grupo.map((n) => n.id))
    const r = (direcao === 'mapa' ? dosDoisLados : emCamadas)(grupo, validas.filter((a) => ids.has(a.de)), vaoCamada, vao)
    const a0 = Math.min(...grupo.map((n) => pegar(r.lugar, n.id).a - n.a / 2))
    const b0 = Math.min(...grupo.map((n) => pegar(r.lugar, n.id).b - n.b / 2))
    const inicio = desce
    const xy = (p: AB): XY => (deitado ? { x: p.a - a0, y: p.b - b0 + inicio } : { x: p.b - b0 + inicio, y: p.a - a0 })
    for (const n of grupo) {
      const c = xy(pegar(r.lugar, n.id))
      const t = pegar(tam, n.id)
      saida.lugar.set(n.id, { x: Math.round(c.x - t.largura / 2), y: Math.round(c.y - t.altura / 2) })
    }
    r.passa.forEach((p, id) => saida.passa.set(id, xy(p)))
    desce += Math.max(...grupo.map((n) => pegar(r.lugar, n.id).b + n.b / 2)) - b0 + vao * 2
  }
  return saida
}
