// A luvinha aberta em 3D (F17), porte de proposta-c/luva3d.js. O modelo e uma palma em placa e cinco dedos em
// capsula; a cada quadro ele e girado, projetado em perspectiva e redesenhado em SVG (sem camadas CSS 3D: a borda
// fica nitida em qualquer angulo e tamanho). A luz e fixa; quem gira e a mao.
// Aqui so ha calculo puro: dado o angulo, o salto e o tamanho, devolve o que desenhar, em ordem de profundidade.
// Quem escreve isso no SVG (por ref, sem React por quadro) e o Luvinha.tsx.

type Vec3 = readonly [number, number, number]
type Ponto = readonly [number, number, ...number[]]

interface Dedo {
  x: number
  y: number
  /** profundidade da base */
  zb: number
  /** inclinacao em graus (+ para a direita) */
  a: number
  /** comprimento */
  c: number
  /** raio */
  r: number
  /** quanto a ponta avanca para quem olha (mao relaxada, nao espalmada) */
  z: number
}

interface Palma {
  cy: number
  w: number
  h: number
  r: number
  /** espessura da placa */
  t: number
}

/** Dedos: indicador a minimo e, por ultimo, o polegar. */
const DEDOS: readonly Dedo[] = [
  { x: -0.34, y: 0.03, zb: 0, a: -14, c: 0.7, r: 0.135, z: 0.13 },
  { x: -0.11, y: 0.08, zb: 0, a: -4, c: 0.8, r: 0.14, z: 0.11 },
  { x: 0.13, y: 0.05, zb: 0, a: 8, c: 0.72, r: 0.135, z: 0.11 },
  { x: 0.35, y: -0.04, zb: 0, a: 22, c: 0.55, r: 0.12, z: 0.13 },
  { x: -0.4, y: -0.42, zb: 0.05, a: -62, c: 0.55, r: 0.15, z: 0.3 },
]
const POLEGAR = DEDOS.length - 1
const PALMA: Palma = { cy: -0.36, w: 0.98, h: 0.92, r: 0.34, t: 0.3 }
/** Repouso em tres quartos, visto um pouco de cima. */
const POSE = { giro: -28, inclina: 11, rola: -5 }

const norma = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2])
  return [v[0] / l, v[1] / l, v[2] / l]
}
const LUZ: Vec3 = norma([-0.45, 0.7, 0.55]) // de cima, da esquerda e da frente
const LUZ2: Ponto = (() => {
  const l = Math.hypot(LUZ[0], LUZ[1])
  return [LUZ[0] / l, -LUZ[1] / l] // a mesma luz no plano da tela (y para baixo)
})()
const D = 7
const K = 27
const CX = 32
const CY = 33.5
/** Contorno da luva: o mesmo nos dois temas (a luva e branca com tinta escura). */
export const TINTA = '#16171A'

/** Uma volta a cada 7 s; descansa nos primeiros 72% dela. */
export const PERIODO = 7000
export const PARADA = 0.72
/** Ate este tamanho (px) os dedos abrem e engrossam; a 16 px ela nem gira (Luvinha.tsx). */
export const TAMANHO_PEQUENO = 24

const rad = (g: number): number => (g * Math.PI) / 180
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

/** Suavizacao do giro (cubica de entrada e saida). */
const suave = (u: number): number => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2)

export interface PoseNoTempo {
  /** giro alem do repouso, em graus: 0 a 360 */
  graus: number
  /** 0 a 1: a mao sobe um pouco ao girar */
  salto: number
}

/** Onde a luva esta num instante (ms): descansa em tres quartos, gira uma volta e para. Periodica em PERIODO. */
export function poseNoTempo(ms: number): PoseNoTempo {
  const fase = (((ms % PERIODO) + PERIODO) % PERIODO) / PERIODO
  const u = fase < PARADA ? 0 : suave((fase - PARADA) / (1 - PARADA))
  return { graus: 360 * u, salto: Math.sin(Math.PI * u) }
}

/** Quantos ms faltam para a luva voltar a se mexer; 0 quando ja esta girando. Deixa o relogio dormir no descanso. */
export function msAteMexer(ms: number): number {
  const dentro = ((ms % PERIODO) + PERIODO) % PERIODO
  const inicio = PARADA * PERIODO
  return dentro < inicio ? inicio - dentro : 0
}

export interface Modelo {
  dedos: readonly Dedo[]
  palma: Palma
}

/** Tamanho optico: em 24 px ou menos os dedos abrem mais e engrossam, para sobrar espaco entre eles. */
export function modeloPara(tamanho: number): Modelo {
  if (tamanho > TAMANHO_PEQUENO) return { dedos: DEDOS, palma: PALMA }
  return {
    dedos: DEDOS.map((d, i) => ({ ...d, a: i === POLEGAR ? d.a : d.a * 1.6, x: d.x * 1.08, r: d.r * 1.12 })),
    palma: PALMA,
  }
}

function girar(p: Vec3, th: number, ph: number, ro: number): Vec3 {
  let [x, y, z] = p
  let c = Math.cos(ro)
  let s = Math.sin(ro)
  ;[x, y] = [x * c - y * s, x * s + y * c]
  c = Math.cos(th)
  s = Math.sin(th)
  ;[x, z] = [x * c + z * s, -x * s + z * c]
  c = Math.cos(ph)
  s = Math.sin(ph)
  ;[y, z] = [y * c - z * s, y * s + z * c]
  return [x, y, z]
}

/** Perspectiva: [x, y, ampliacao] na grade 64x64 do SVG. */
const projetar = (p: Vec3, dy: number): Vec3 => {
  const k = D / (D - p[2])
  return [CX + K * p[0] * k, CY + dy - K * p[1] * k, k]
}

/** Tom do material: 0 = sombra mais funda, 1 = branco. */
function tom(t: number): string {
  const f = Math.max(0, Math.min(1, t))
  const c = [0x8c, 0x96, 0xa2].map((v) => Math.round(v + (255 - v) * f))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}

const caminho = (pts: readonly Ponto[]): string =>
  'M' + pts.map((p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z'

function circulo(c: Ponto, r: number, n = 24): Ponto[] {
  return Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n
    return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)] as const
  })
}

/** Contorno de uma capsula vista em perspectiva: o envelope de dois circulos. */
function capsula(a: Vec3, ra: number, b: Vec3, rb: number): Ponto[] {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const L = Math.hypot(dx, dy)
  if (L < Math.abs(ra - rb) + 1e-6) return ra > rb ? circulo([a[0], a[1]], ra) : circulo([b[0], b[1]], rb)
  const f = Math.atan2(dy, dx)
  const g = Math.acos((ra - rb) / L)
  const N = 14
  const pts: Ponto[] = []
  for (let i = 0; i <= N; i++) {
    const t = f - g + (2 * g * i) / N
    pts.push([b[0] + rb * Math.cos(t), b[1] + rb * Math.sin(t)])
  }
  for (let i = 0; i <= N; i++) {
    const t = f + g + ((2 * Math.PI - 2 * g) * i) / N
    pts.push([a[0] + ra * Math.cos(t), a[1] + ra * Math.sin(t)])
  }
  return pts
}

/** Envoltoria convexa (cadeia monotona). */
function envoltoria(pts: readonly Ponto[]): Ponto[] {
  const p = pts.slice().sort((u, v) => u[0] - v[0] || u[1] - v[1])
  const cruz = (o: Ponto, a: Ponto, b: Ponto): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const monta = (lista: Ponto[]): Ponto[] => {
    const meio: Ponto[] = []
    for (const q of lista) {
      while (meio.length > 1 && cruz(meio[meio.length - 2]!, meio[meio.length - 1]!, q) <= 0) meio.pop()
      meio.push(q)
    }
    return meio.slice(0, -1)
  }
  return monta(p).concat(monta(p.slice().reverse()))
}

function retanguloArredondado({ cy, w, h, r }: Palma, z: number): Vec3[] {
  const cantos: [number, number, number][] = [
    [w / 2 - r, cy + h / 2 - r, 0],
    [-w / 2 + r, cy + h / 2 - r, 90],
    [-w / 2 + r, cy - h / 2 + r, 180],
    [w / 2 - r, cy - h / 2 + r, 270],
  ]
  const pts: Vec3[] = []
  for (const [x, y, a0] of cantos) {
    for (let i = 0; i <= 9; i++) {
      const t = rad(a0 + (90 * i) / 9)
      pts.push([x + r * Math.cos(t), y + r * Math.sin(t), z])
    }
  }
  return pts
}

export interface ParadaDeCor {
  offset: number
  cor: string
}

/** Um degrade linear em coordenadas do usuario; `id` e local ('p', 'b', 'd0'..'d4'): quem desenha poe o prefixo. */
export interface Degrade {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
  paradas: ParadaDeCor[]
}

export interface Peca {
  d: string
  /** id local do degrade que a preenche */
  degrade: string
}

export interface Desenho {
  /** sempre 7, na mesma ordem: palma ('p', 'b') e os 5 dedos ('d0'..'d4'); mesmos ids e mesma quantidade de paradas */
  degrades: Degrade[]
  /** sombra no chao; null no modelo pequeno */
  sombra: { cx: number; rx: number; ry: number; opacidade: number } | null
  /** contornos pretos (palma e 5 dedos), do fundo para a frente */
  silhuetas: string[]
  /** as pecas coloridas, do fundo para a frente (6 ou 7: a face da palma some de perfil) */
  pecas: Peca[]
  /** espessura do contorno preto (metade de cada lado) na grade 64 */
  contorno: number
  /** espessura da linha fina entre as pecas; null abaixo de 28 px */
  linhaFina: number | null
}

interface Item {
  z: number
  silhueta: string
  pecas: Peca[]
}

/** Quanto vale 1 px da tela na grade 64: o contorno e medido em pixels da tela. */
const pxDaTela = (tamanho: number): number => (tamanho >= 48 ? 1.15 : tamanho >= 28 ? 1 : 0.95)

/** O desenho de um quadro. graus = giro alem da pose de repouso; salto = 0..1. Tudo finito em qualquer angulo. */
export function desenharLuva(tamanho: number, graus: number, salto: number): Desenho {
  const { dedos, palma } = modeloPara(tamanho)
  const T = rad(POSE.giro + graus)
  const P = rad(POSE.inclina)
  const R = rad(POSE.rola)
  const g = (p: Vec3): Vec3 => girar(p, T, P, R)
  const dy = -2.2 * salto
  const w = (pxDaTela(tamanho) * 64) / tamanho
  const itens: Item[] = []
  const degrades: Degrade[] = []
  const todos: Ponto[] = []
  const Rf = 20

  // Palma: as duas faces; a envoltoria dos dois contornos da a borda da placa
  const pf = retanguloArredondado(palma, palma.t / 2).map((p) => projetar(g(p), dy))
  const pt = retanguloArredondado(palma, -palma.t / 2).map((p) => projetar(g(p), dy))
  todos.push(...pf, ...pt)
  const nF = g([0, 0, 1])
  const cF = g([0, palma.cy, palma.t / 2])
  const paraOlho = norma([-cF[0], -cF[1], D - cF[2]])
  const veFrente = dot(nF, paraOlho) > 0
  const n: Vec3 = veFrente ? nF : [-nF[0], -nF[1], -nF[2]]
  const face = veFrente ? pf : pt
  const luzFace = Math.max(0, dot(n, LUZ))
  const cen = face.reduce<Ponto>((s, p) => [s[0] + p[0] / face.length, s[1] + p[1] / face.length], [0, 0])
  const eixoLuz = { x1: cen[0] + LUZ2[0] * Rf, y1: cen[1] + LUZ2[1] * Rf, x2: cen[0] - LUZ2[0] * Rf, y2: cen[1] - LUZ2[1] * Rf }
  degrades.push({
    id: 'p',
    ...eixoLuz,
    paradas: [
      { offset: 0, cor: tom(0.86 + 0.2 * luzFace) },
      { offset: 0.55, cor: tom(0.8 + 0.2 * luzFace) },
      { offset: 1, cor: tom(0.56 + 0.24 * luzFace) },
    ],
  })
  degrades.push({
    id: 'b',
    ...eixoLuz,
    paradas: [
      { offset: 0, cor: tom(0.72) },
      { offset: 1, cor: tom(0.38) },
    ],
  })
  const borda = caminho(envoltoria([...pf, ...pt]))
  const pecasPalma: Peca[] = [{ d: borda, degrade: 'b' }]
  if (Math.abs(dot(n, paraOlho)) > 0.04) pecasPalma.push({ d: caminho(face), degrade: 'p' })
  itens.push({ z: g([0, palma.cy, 0])[2], silhueta: borda, pecas: pecasPalma })

  // Dedos
  dedos.forEach((d, i) => {
    const a = rad(d.a)
    const base = g([d.x, d.y, d.zb])
    const ponta = g([d.x + d.c * Math.sin(a), d.y + d.c * Math.cos(a), d.z])
    const pb = projetar(base, dy)
    const pp = projetar(ponta, dy)
    const rb = K * d.r * pb[2]
    const rp = K * d.r * pp[2] * 0.96
    const contorno = capsula(pb, rb, pp, rp)
    todos.push(...contorno)
    const L = Math.hypot(pp[0] - pb[0], pp[1] - pb[1]) || 1
    let nn: Ponto = [-(pp[1] - pb[1]) / L, (pp[0] - pb[0]) / L]
    if (nn[0] * LUZ2[0] + nn[1] * LUZ2[1] < 0) nn = [-nn[0], -nn[1]]
    const eixo = norma(sub(ponta, base))
    const luz = Math.sqrt(Math.max(0, 1 - dot(eixo, LUZ) ** 2))
    const mx = (pb[0] + pp[0]) / 2
    const my = (pb[1] + pp[1]) / 2
    const rm = (rb + rp) / 2
    degrades.push({
      id: `d${i}`,
      x1: mx + nn[0] * rm,
      y1: my + nn[1] * rm,
      x2: mx - nn[0] * rm,
      y2: my - nn[1] * rm,
      paradas: [
        { offset: 0, cor: tom(0.74 + 0.2 * luz) },
        { offset: 0.3, cor: tom(1) },
        { offset: 0.68, cor: tom(0.82) },
        { offset: 1, cor: tom(0.5) },
      ],
    })
    const dc = caminho(contorno)
    itens.push({ z: (base[2] + ponta[2]) / 2 + 0.02, silhueta: dc, pecas: [{ d: dc, degrade: `d${i}` }] })
  })

  itens.sort((u, v) => u.z - v.z)
  const xs = todos.map((p) => p[0])
  const xMin = Math.min(...xs)
  const xMax = Math.max(...xs)
  const pequeno = tamanho <= TAMANHO_PEQUENO
  return {
    degrades,
    sombra: pequeno ? null : { cx: (xMin + xMax) / 2, rx: (xMax - xMin) * 0.46 * (1 - 0.18 * salto), ry: 2.8, opacidade: 0.3 - 0.12 * salto },
    silhuetas: itens.map((it) => it.silhueta),
    pecas: itens.flatMap((it) => it.pecas),
    contorno: 2 * w,
    linhaFina: tamanho >= 28 ? w * 0.7 : null,
  }
}
