// JSON e CSV do leitor (D116): do texto para o que a arvore e a tabela desenham. Puro, com teste.

/** Numero que o JavaScript arredondaria (ex.: um id de 20 digitos): fica como esta escrito no arquivo. */
export class NumeroCru {
  constructor(readonly escrito: string) {}
}

export type LeituraJson = { ok: true; valor: unknown } | { ok: false }

type Restaurar = (chave: string, valor: unknown, contexto?: { source?: string }) => unknown
const comNumeroFiel: Restaurar = (_chave, valor, contexto) => {
  const escrito = contexto?.source
  return typeof valor === 'number' && escrito !== undefined && /^-?\d{16,}$/.test(escrito) && String(valor) !== escrito ? new NumeroCru(escrito) : valor
}

/** JSON com comentario ou estragado: `ok: false`, e o leitor mostra o texto. */
export function lerJson(texto: string): LeituraJson {
  try {
    return { ok: true, valor: JSON.parse(texto, comNumeroFiel) as unknown }
  } catch {
    return { ok: false }
  }
}

/** Os filhos de um objeto ou lista; null = valor simples. */
export function filhosDe(valor: unknown): [string, unknown][] | null {
  if (valor === null || typeof valor !== 'object' || valor instanceof NumeroCru) return null
  return Object.entries(valor)
}

/** Quantos itens a arvore inteira tem, parando em `teto` (para nao abrir tudo num arquivo enorme). */
export function contarNos(valor: unknown, teto: number): number {
  let total = 0
  const fila = [valor]
  while (fila.length > 0 && total < teto) {
    total++
    for (const [, filho] of filhosDe(fila.pop()) ?? []) fila.push(filho)
  }
  return total
}

/** O separador da primeira linha, fora das aspas: ponto e virgula (Excel em portugues), tab ou virgula. */
function separadorDe(texto: string): string {
  const linha = (texto.split(/\r?\n/, 1)[0] ?? '').replace(/"[^"]*"/g, '')
  const quantos = (s: string): number => linha.split(s).length
  return [';', '\t', ','].reduce((melhor, s) => (quantos(s) > quantos(melhor) ? s : melhor), ',')
}

/** Linhas e colunas de um CSV; aspas podem guardar separador, quebra de linha e "" (aspas de verdade). */
export function lerTabela(texto: string): string[][] {
  const separador = separadorDe(texto)
  const linhas: string[][] = []
  let linha: string[] = []
  let campo = ''
  let aspas = false
  const fecharLinha = (): void => {
    linha.push(campo)
    if (linha.length > 1 || linha[0] !== '') linhas.push(linha)
    linha = []
    campo = ''
  }
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (aspas) {
      if (c !== '"') campo += c
      else if (texto[i + 1] === '"') campo += texto[i++]
      else aspas = false
    } else if (c === '"' && campo === '') aspas = true
    else if (c === separador) {
      linha.push(campo)
      campo = ''
    } else if (c === '\n') fecharLinha()
    else if (c !== '\r') campo += c
  }
  if (campo !== '' || linha.length > 0) fecharLinha()
  return linhas
}
