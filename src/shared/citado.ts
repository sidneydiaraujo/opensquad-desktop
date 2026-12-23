// Texto que o agente escreveu no terminal e parece um arquivo ou uma pasta (Fatia 50). Puro: o main usa
// para procurar so dentro das pastas salvas, e a tela para juntar as perguntas repetidas.

/** O arquivo achado: sempre uma pasta salva e o caminho relativo a ela. */
export interface AchadoCitado {
  repoId: string
  relativo: string
}

/** Quantos textos e pastas cabem numa pergunta (a tela divide em lotes). */
export const MAXIMO_DE_CITADOS = 200
export const MAXIMO_DE_PASTAS_CITADAS = 6

/** Sem ":linha:coluna", com / e sem "./" na frente; "/c/x" (Git Bash) vira "C:/x"; "~/x" vira a pasta do usuario. */
export function limparCitado(texto: string, home = ''): string {
  let limpo = texto.trim().replace(/(?::\d+){1,2}$/, '').replace(/\\/g, '/')
  if (home && /^~\//.test(limpo)) limpo = `${home.replace(/\\/g, '/').replace(/\/+$/, '')}${limpo.slice(1)}`
  limpo = limpo.replace(/^\/([A-Za-z])\//, (_t, letra: string) => `${letra.toUpperCase()}:/`)
  return limpo.replace(/^(\.\/)+/, '')
}

export const ehAbsoluto = (limpo: string): boolean => /^([A-Za-z]:)?\//.test(limpo)

/** O que sobra de `absoluto` dentro de `raiz` ('' = a propria raiz); null = fora dela. Sem ligar para maiusculas. */
export function dentroDe(raiz: string, absoluto: string): string | null {
  const base = raiz.replace(/\\/g, '/').replace(/\/+$/, '')
  if (absoluto.replace(/\/+$/, '').toLowerCase() === base.toLowerCase()) return ''
  return absoluto.toLowerCase().startsWith(`${base}/`.toLowerCase()) ? absoluto.slice(base.length + 1) : null
}

/** Junta pasta e nome resolvendo "." e ".."; null se sair para antes do comeco. Os dois com /. */
export function juntar(pasta: string, nome: string): string | null {
  const partes: string[] = []
  for (const p of `${pasta}/${nome}`.split('/')) {
    if (p === '' || p === '.') continue
    if (p !== '..') partes.push(p)
    else if (partes.pop() === undefined) return null
  }
  return partes.join('/')
}
