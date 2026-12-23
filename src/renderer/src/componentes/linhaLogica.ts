// O texto do terminal como o agente escreveu (T8.3, Fatia 50): junta o que a tela quebrou em varias linhas e sabe em
// que celula cada letra esta. Duas quebras: a do proprio xterm (`isWrapped`) e a do Claude, que corta sozinho o caminho
// que nao cabe e recua a linha de baixo. Puro.

interface CelulaLida {
  getWidth(): number
  getChars(): string
}

export interface LinhaLida {
  readonly isWrapped: boolean
  readonly length: number
  getCell(x: number): CelulaLida | undefined
}

export interface BufferLido {
  getLine(i: number): LinhaLida | undefined
}

/** Celula do buffer (1-based), como o xterm pede no range do link. */
export interface Celula {
  x: number
  y: number
}

export interface TextoComCelulas {
  texto: string
  /** Para cada letra do texto, a celula onde ela comeca e onde termina. */
  inicio: Celula[]
  fim: Celula[]
}

/** Uma linha que o terminal quebrou em varias (caminho longo) vira um texto so (T8.3). */
const MAIS_LINHAS = 20
/** Linha que chega a menos disto da borda pode ter sido cortada pelo Claude no meio do caminho. */
const FOLGA_DA_BORDA = 3
/** Quantas vezes um caminho so pode ter sido cortado, para cima e para baixo. */
const MAIS_CORTES = 3
/** Linhas acima do nome em que uma pasta citada ainda vale ("Os arquivos estao em C:\x\docs:"). */
const LINHAS_DA_PASTA = 25

/** Texto de uma linha logica (a primeira e as que continuam nela). `y` de cada parte e 1-based. */
export function textoDaLinhaLogica(partes: Array<{ y: number; linha: LinhaLida }>, colunas: number): TextoComCelulas {
  let texto = ''
  const inicio: Celula[] = []
  const fim: Celula[] = []
  for (const { y, linha } of partes) {
    for (let x = 0; x < Math.min(linha.length, colunas); x++) {
      const celula = linha.getCell(x)
      const largura = celula?.getWidth() ?? 1
      if (largura === 0) continue // segunda metade de uma letra larga (emoji, CJK)
      const letras = celula?.getChars() || ' '
      for (let i = 0; i < letras.length; i++) {
        inicio.push({ x: x + 1, y })
        fim.push({ x: x + largura, y })
      }
      texto += letras
    }
  }
  return { texto, inicio, fim }
}

/** Linhas do buffer (0-based) que formam a linha logica que contem `indice`. */
export function partesDaLinha(buffer: BufferLido, indice: number): Array<{ y: number; linha: LinhaLida }> {
  let primeira = indice
  while (primeira > 0 && buffer.getLine(primeira)?.isWrapped && indice - primeira < MAIS_LINHAS) primeira--
  const partes: Array<{ y: number; linha: LinhaLida }> = []
  for (let i = primeira; partes.length <= MAIS_LINHAS * 2; i++) {
    const linha = buffer.getLine(i)
    if (!linha || (i > primeira && !linha.isWrapped)) break
    partes.push({ y: i + 1, linha })
  }
  return partes
}

/** O fim desta linha encosta na borda com letra de caminho: a de baixo pode ser o resto dele. */
function cortadaNaBorda(t: TextoComCelulas, colunas: number): boolean {
  const cheio = t.texto.trimEnd()
  return /[\p{L}\p{N}_\\/.@+-]$/u.test(cheio) && (t.fim[cheio.length - 1]?.x ?? 0) > colunas - FOLGA_DA_BORDA
}

/** Cola a linha de baixo na de cima, sem os espacos do fim de uma e do recuo da outra. */
function colar(cima: TextoComCelulas, baixo: TextoComCelulas): TextoComCelulas {
  const ate = cima.texto.trimEnd().length
  const desde = baixo.texto.length - baixo.texto.trimStart().length
  return {
    texto: cima.texto.slice(0, ate) + baixo.texto.slice(desde),
    inicio: [...cima.inicio.slice(0, ate), ...baixo.inicio.slice(desde)],
    fim: [...cima.fim.slice(0, ate), ...baixo.fim.slice(desde)],
  }
}

/**
 * Leituras possiveis da linha `indice` (0-based): ela sozinha e, se parece cortada na borda, colada nas vizinhas.
 * Quem decide qual vale e o main: so vira link o arquivo que existe.
 */
export function leiturasDaLinha(buffer: BufferLido, indice: number, colunas: number): TextoComCelulas[] {
  const propria = lerLogica(buffer, indice, colunas)
  if (!propria) return []
  const colada = colarAbaixo(buffer, colarAcima(buffer, propria, colunas), colunas)
  return colada === propria ? [propria] : [propria, colada]
}

function lerLogica(buffer: BufferLido, indice: number, colunas: number): TextoComCelulas | null {
  const partes = indice < 0 ? [] : partesDaLinha(buffer, indice)
  return partes.length > 0 ? textoDaLinhaLogica(partes, colunas) : null
}

function colarAcima(buffer: BufferLido, texto: TextoComCelulas, colunas: number): TextoComCelulas {
  let colada = texto
  for (let n = 0; n < MAIS_CORTES; n++) {
    const cima = lerLogica(buffer, (colada.inicio[0]?.y ?? 1) - 2, colunas) // y e 1-based; o buffer, 0-based
    if (!cima || !cortadaNaBorda(cima, colunas)) break
    colada = colar(cima, colada)
  }
  return colada
}

function colarAbaixo(buffer: BufferLido, texto: TextoComCelulas, colunas: number): TextoComCelulas {
  let colada = texto
  for (let n = 0; n < MAIS_CORTES && cortadaNaBorda(colada, colunas); n++) {
    const baixo = lerLogica(buffer, colada.fim[colada.fim.length - 1]?.y ?? 0, colunas)
    if (!baixo || baixo.texto.trim() === '') break
    colada = colar(colada, baixo)
  }
  return colada
}

// "C:\x\docs", "docs/plano/", "~/projetos/app": com barra e sem extensao no fim
const PASTA = /(?<![\p{L}\p{N}_./\\:@-])((?:[A-Za-z]:[\\/]|~[\\/]|\.{1,2}[\\/])?(?:[\p{L}\p{N}_@.+-]+[\\/])+[\p{L}\p{N}_@+-]*)(?=[\s:,;)\]`'"]|\.?$)/gu

// "Os arquivos ficam em docs:": a palavra antes dos dois pontos no fim da linha (o main confere se ha arquivo la)
const PASTA_ANTES_DOS_PONTOS = /(?<![\p{L}\p{N}_./\\:@-])([\p{L}\p{N}_@+-][\p{L}\p{N}_@.+-]*):$/u

/** Pastas citadas nesta linha, da direita para a esquerda. */
export function pastasNoTexto(texto: string): string[] {
  const comBarra = [...texto.matchAll(PASTA)].map((m) => m[1] ?? '').filter((p) => p.length > 2 && !/^https?:/i.test(p))
  const solta = PASTA_ANTES_DOS_PONTOS.exec(texto)?.[1]
  return [...comBarra, ...(solta ? [solta] : [])].reverse()
}

/** Pastas citadas na linha e logo acima dela, da mais perto para a mais longe, sem repetir. */
export function pastasPorPerto(buffer: BufferLido, indice: number, colunas: number, maximo: number): string[] {
  const achadas: string[] = []
  for (let i = indice; i >= 0 && i > indice - LINHAS_DA_PASTA && achadas.length < maximo; i--) {
    const linha = buffer.getLine(i)
    if (!linha) break
    for (const pasta of pastasNoTexto(textoDaLinhaLogica([{ y: i + 1, linha }], colunas).texto.trimEnd())) {
      if (!achadas.includes(pasta) && achadas.length < maximo) achadas.push(pasta)
    }
  }
  return achadas
}
