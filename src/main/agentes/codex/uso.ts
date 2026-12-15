// Uso do plano de uma conta Codex sem quadro aberto (T48.6, D101): o Codex grava os limites (5 h e semana) em cada
// `token_count` do arquivo da conversa. O ultimo deles, na conversa mais nova da conta, e o uso dela quando o app abre
// ou quando o Codex roda fora do Mãozinha. So leitura; nunca o auth.json.
import { join } from 'node:path'
import type { PainelAgente } from '../../../shared/model'
import { idDoArquivo, type ListarPastas } from './arquivos'
import { lerLinhaCodex } from './eventos'

/** O fim do arquivo basta: o Codex grava um `token_count` a cada resposta. */
export const FIM_LIDO = 512 * 1024

/** O arquivo de conversa mais novo da conta (pelo nome, que comeca com a data e a hora); nenhum -> null. */
export function conversaMaisNova(home: string, disco: ListarPastas): string | null {
  const raiz = join(home, 'sessions')
  const desc = (lista: string[]): string[] => lista.filter((n) => /^\d+$/.test(n)).sort().reverse()
  for (const ano of desc(disco.listar(raiz)))
    for (const mes of desc(disco.listar(join(raiz, ano))))
      for (const dia of desc(disco.listar(join(raiz, ano, mes)))) {
        const pasta = join(raiz, ano, mes, dia)
        const nome = disco
          .listar(pasta)
          .filter((n) => idDoArquivo(n) !== null)
          .sort()
          .at(-1)
        if (nome) return join(pasta, nome)
      }
  return null
}

/** Do fim do arquivo: o ultimo `token_count` com limites e a hora dele; nenhum -> null. Puro. */
export function ultimoUso(texto: string): PainelAgente | null {
  const linhas = texto.split('\n')
  for (let i = linhas.length - 1; i >= 0; i--) {
    const linha = linhas[i] ?? ''
    if (!linha.includes('"rate_limits"')) continue
    const limites = lerLinhaCodex(linha).painel?.limites
    if (!limites || (!limites.cincoHoras && !limites.semana)) continue
    const quando = Date.parse(/"timestamp":"([^"]+)"/.exec(linha)?.[1] ?? '')
    if (Number.isNaN(quando)) continue
    return { modelo: null, esforco: null, contexto: null, limites, quando }
  }
  return null
}
