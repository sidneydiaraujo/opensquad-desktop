// Contraste WCAG entre duas cores (D87): luminancia relativa, razao e composicao de cor com alfa.
// Funcao pura, sem tela: o teste de `contraste.test.ts` passa todos os pares do contrato por aqui.

export interface Rgba {
  r: number
  g: number
  b: number
  a: number
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const FUNCAO = /^rgba?\(\s*([^)]*)\)$/i

function lerHex(corpo: string): Rgba {
  const h = corpo.length === 3 ? [...corpo].map((c) => c + c).join('') : corpo
  const canal = (i: number): number => parseInt(h.slice(i, i + 2), 16)
  return { r: canal(0), g: canal(2), b: canal(4), a: 1 }
}

function lerFuncao(argumentos: string): Rgba | null {
  const n = argumentos.split(',').map((p) => (p.trim() === '' ? NaN : Number(p)))
  if (n.length !== 3 && n.length !== 4) return null
  const [r = NaN, g = NaN, b = NaN, a = 1] = n
  const dentro = (v: number, maior: number): boolean => v >= 0 && v <= maior // NaN nunca entra
  return [r, g, b].every((v) => dentro(v, 255)) && dentro(a, 1) ? { r, g, b, a } : null
}

/** Aceita `#rgb`, `#rrggbb`, `rgb(r, g, b)` e `rgba(r, g, b, a)` (virgulas). Qualquer outra coisa lanca erro. */
export function lerCor(texto: string): Rgba {
  const t = texto.trim()
  const hex = HEX.exec(t)?.[1]
  if (hex) return lerHex(hex)
  const fn = FUNCAO.exec(t)?.[1]
  const lida = fn === undefined ? null : lerFuncao(fn)
  if (lida) return lida
  throw new Error(`Cor nao reconhecida: "${texto}"`)
}

/** Mistura `cor` (com o alfa dela) sobre `fundo`; o resultado e opaco. */
export function comporSobre(cor: Rgba, fundo: Rgba): Rgba {
  const a = cor.a
  return {
    r: cor.r * a + fundo.r * (1 - a),
    g: cor.g * a + fundo.g * (1 - a),
    b: cor.b * a + fundo.b * (1 - a),
    a: 1,
  }
}

function canalLinear(v: number): number {
  const c = v / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** Luminancia relativa WCAG de uma cor opaca (0 = preto, 1 = branco). */
export function luminancia(cor: Rgba): number {
  return 0.2126 * canalLinear(cor.r) + 0.7152 * canalLinear(cor.g) + 0.0722 * canalLinear(cor.b)
}

/**
 * Razao de contraste (1 a 21) do texto sobre o fundo. Fundo com alfa e misturado sobre `base`
 * (o `--chao` do tema, ou o que o par pedir); texto com alfa e misturado sobre o fundo ja opaco.
 */
export function razaoDeContraste(texto: string, fundo: string, base = '#ffffff'): number {
  const fundoOpaco = comporSobre(lerCor(fundo), comporSobre(lerCor(base), { r: 255, g: 255, b: 255, a: 1 }))
  const textoOpaco = comporSobre(lerCor(texto), fundoOpaco)
  const a = luminancia(textoOpaco)
  const b = luminancia(fundoOpaco)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}
