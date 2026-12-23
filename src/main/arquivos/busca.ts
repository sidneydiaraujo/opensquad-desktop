// Busca de arquivo pelo nome nas pastas da lista (Ctrl+K, T12.1), em cima da lista guardada de cada pasta (indice.ts):
// anda em largura, pula git, dependencias e builds, para num teto de itens e nunca trava o main (Fatia 50).
import type { Repo } from '../../shared/model'
import { pontuar } from '../../shared/pontuar'

export interface AchadoArquivo {
  repoId: string
  relativo: string
}

export interface LimitesBusca {
  visitas: number
  resultados: number
}

const PADRAO: LimitesBusca = { visitas: 20_000, resultados: 30 }

type Nota = AchadoArquivo & { nota: number }

/** O nome do arquivo pesa mais que a pasta dele; null = nao combina. */
function notaDe(texto: string, relativo: string): number | null {
  const peloNome = pontuar(texto, relativo.slice(relativo.lastIndexOf('/') + 1))
  if (peloNome !== null) return peloNome + 50
  return pontuar(texto, relativo)
}

/** Arquivos (nunca pastas) cujo caminho combina, dos melhores para os piores. */
export async function buscarArquivos(
  repos: Repo[],
  texto: string,
  indice: { obter(raiz: string, teto?: number): Promise<string[]> },
  limites = PADRAO,
): Promise<AchadoArquivo[]> {
  if (texto.trim().length < 2 || repos.length === 0) return []
  const teto = Math.max(1, Math.floor(limites.visitas / repos.length))
  const notas: Nota[] = []
  for (const repo of repos) {
    for (const relativo of await indice.obter(repo.caminho, teto)) {
      const nota = notaDe(texto, relativo)
      if (nota !== null) notas.push({ repoId: repo.id, relativo, nota })
    }
  }
  return notas
    .sort((a, b) => b.nota - a.nota)
    .slice(0, limites.resultados)
    .map(({ repoId, relativo }) => ({ repoId, relativo }))
}
