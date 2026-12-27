// Cores do codigo no leitor (D116): uma expressao por familia de linguagem, sem dependencia. Nao e um compilador: separa
// comentario, texto, numero, palavra da linguagem e nome de campo, o bastante para ler. Puro; as cores sao de leitor.css.

export type ClasseDeCodigo = 'comentario' | 'texto' | 'numero' | 'palavra' | 'nome'
export interface Pedaco {
  classe: ClasseDeCodigo | null
  texto: string
}

/** Acima disto o codigo aparece sem cor: milhares de pedacos deixariam o leitor lento para abrir. */
export const LIMITE_COR = 150_000

const ASPAS = String.raw`"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?`
const NUMERO = String.raw`(?<numero>\b(?:0x[\da-f]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)\b)`
const PALAVRA = String.raw`(?<palavra>[A-Za-z_$][\w$]*)`

const FAMILIAS = {
  c: String.raw`(?<comentario>\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(?<texto>` + '`(?:\\\\[\\s\\S]|[^`\\\\])*`?|' + `${ASPAS})|${NUMERO}|${PALAVRA}`,
  cerquilha: String.raw`(?<comentario>(?<![^\s])#[^\n]*)|(?<texto>"""[\s\S]*?(?:"""|$)|${ASPAS})|(?<nome>(?<=^[ \t-]*)[\w.-]+(?=\s*[:=](?:\s|$)))|${NUMERO}|${PALAVRA}`,
  sql: String.raw`(?<comentario>--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(?<texto>${ASPAS})|${NUMERO}|${PALAVRA}`,
  marca: String.raw`(?<comentario><!--[\s\S]*?(?:-->|$))|(?<palavra><\/?[A-Za-z][\w:.-]*|\/?>)|(?<nome>[\w:@.-]+(?==["']))|(?<texto>(?<==)(?:"[^"]*"|'[^']*'))`,
  css: String.raw`(?<comentario>\/\*[\s\S]*?(?:\*\/|$))|(?<texto>${ASPAS})|(?<palavra>@[\w-]+)|(?<nome>(?<=[{;]\s*|^\s*)[\w-]+(?=\s*:\s))|(?<numero>#[\da-f]{3,8}\b|\b\d+(?:\.\d+)?(?:[a-z]+\b|%)?)`,
  json: String.raw`(?<comentario>\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(?<nome>"(?:\\.|[^"\\\n])*"(?=\s*:))|(?<texto>"(?:\\.|[^"\\\n])*"?)|${NUMERO}|(?<palavra>\b(?:true|false|null)\b)`,
} as const
type Familia = keyof typeof FAMILIAS

const EXTENSOES: Record<Familia, string> = {
  c: 'ts tsx js jsx mjs cjs go rs java kt kts cs c h cpp hpp cc php gradle proto graphql gql scss less sass',
  cerquilha: 'py rb sh bash zsh ps1 psm1 psd1 yml yaml toml ini cfg conf env properties gitignore dockerfile makefile tf editorconfig npmrc',
  sql: 'sql',
  marca: 'html htm xml svg vue svelte',
  css: 'css',
  json: 'json jsonc json5 webmanifest',
}
const FAMILIA_DA_EXTENSAO = new Map(
  (Object.keys(EXTENSOES) as Familia[]).flatMap((f) => EXTENSOES[f].split(' ').map((e) => [e, f] as const)),
)

const DA_LINGUAGEM = new Set(
  (
    'abstract and as async await begin break by case catch class const continue create def default delete do done elif else end enum ' +
    'except export extends false final finally fn for foreach from func function group if implements import in insert instanceof ' +
    'interface into is join lambda let limit match mut namespace new nil none not null of on or order package param pass private ' +
    'protected public raise readonly return select self set static struct super switch table then this throw trait true try type ' +
    'typeof undefined union update use using values var void where while with yield'
  ).split(' '),
)

export function familiaDe(relativo: string): Familia | null {
  const nome = relativo.slice(relativo.lastIndexOf('/') + 1).toLowerCase()
  return FAMILIA_DA_EXTENSAO.get(nome.slice(nome.lastIndexOf('.') + 1)) ?? null
}

/** O texto em pedacos; juntos, sao sempre o texto inteiro. Arquivo sem familia ou grande demais volta inteiro, sem cor. */
export function colorir(texto: string, relativo: string): Pedaco[] {
  const familia = familiaDe(relativo)
  if (!familia || texto.length > LIMITE_COR) return [{ classe: null, texto }]
  const pedacos: Pedaco[] = []
  let ate = 0
  for (const achado of texto.matchAll(new RegExp(FAMILIAS[familia], 'gim'))) {
    const grupos = achado.groups ?? {}
    const classe = (Object.keys(grupos) as ClasseDeCodigo[]).find((g) => grupos[g] !== undefined)
    if (!classe || achado[0] === '') continue
    const comum = classe === 'palavra' && familia !== 'marca' && familia !== 'css' && !DA_LINGUAGEM.has(familia === 'sql' ? achado[0].toLowerCase() : achado[0])
    if (comum) continue // nome qualquer do codigo: fica na cor do texto
    if (achado.index > ate) pedacos.push({ classe: null, texto: texto.slice(ate, achado.index) })
    pedacos.push({ classe, texto: achado[0] })
    ate = achado.index + achado[0].length
  }
  if (ate < texto.length) pedacos.push({ classe: null, texto: texto.slice(ate) })
  return pedacos
}
