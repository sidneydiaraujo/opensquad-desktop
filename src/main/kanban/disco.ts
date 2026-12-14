// Disco de verdade do kanban (D52): so o KANBAN.md e o .git/info/exclude da pasta do projeto.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { Quadro, Repo } from '../../shared/model'
import { log } from '../log'
import {
  ARQUIVO_KANBAN,
  garantirKanban,
  nomeDoCard,
  regraDoKanban,
  regraDoKanbanNoProjeto,
  repoDoKanban,
  type DiscoKanban,
} from './kanban'
import { ehProjeto, localDoKanban } from './projeto'

export const discoKanban: DiscoKanban = {
  existe: (c) => existsSync(c),
  ehPasta: (c) => existsSync(c) && statSync(c).isDirectory(),
  ler: (c) => readFileSync(c, 'utf8'),
  escrever: (c, t) => writeFileSync(c, t, 'utf8'),
  criarPasta: (c) => mkdirSync(c, { recursive: true }),
}

/** Avisos de `prepararKanban`: `aoCriar` recebe o repo quando o arquivo nasceu na pasta dele; `aoSeguir`, o caminho do arquivo. */
export interface GanchosDoKanban {
  aoCriar?: (repoId: string) => void
  aoSeguir?: (arquivo: string) => void
}

const nada = (): void => undefined
const completar = (g: GanchosDoKanban): Required<GanchosDoKanban> => ({ aoCriar: g.aoCriar ?? nada, aoSeguir: g.aoSeguir ?? nada })

/**
 * O kanban do quadro e a regra do agente; sem kanban ou falha de disco: null. Um kanban so por
 * projeto (A22): vale o que ja existe na pasta ou acima, ate a raiz do repositorio git. `quadro.kanban`
 * falso: nenhum. Verdadeiro: usa o existente ou cria. Ausente (quadros de antes da A22): so usa o
 * existente, nunca cria. `ganchos.aoSeguir` recebe o caminho do KANBAN.md que o agente vai usar (achado ou
 * criado): o rastreador (Fatia 47) comeca a segui-lo.
 */
export function prepararKanban(
  quadro: Quadro,
  obterRepo: (id: string) => Repo,
  ganchos: GanchosDoKanban = {},
  disco: DiscoKanban = discoKanban,
): string | null {
  const { aoCriar, aoSeguir } = completar(ganchos)
  if (quadro.kanban === false) return null
  try {
    const repo = obterRepo(quadro.repoId)
    const projeto = repoDoKanban(repo, obterRepo)
    const nome = nomeDoCard(quadro, repo)
    const local = localDoKanban(projeto.caminho, disco.existe)
    const arquivo = join(local.pasta, ARQUIVO_KANBAN)
    if (!local.existe) {
      if (quadro.kanban !== true) return null
      // a home ou uma pasta de varios projetos: o kanban nasce na pasta do projeto, na 1a escrita (A16)
      if (!local.git && !ehProjeto(projeto.caminho, disco.existe)) return regraDoKanbanNoProjeto(projeto.caminho, nome)
      const { criado } = garantirKanban(local.pasta, basename(local.pasta), disco)
      if (criado && local.pasta === projeto.caminho) aoCriar(projeto.id)
    }
    aoSeguir(arquivo)
    return regraDoKanban(arquivo, nome)
  } catch (e) {
    log('warn', `kanban: não deu para preparar o ${quadro.id}: ${e instanceof Error ? e.message : String(e)}`)
    return null
  }
}

/** A janela "Novo quadro" (A22): o projeto desta pasta ja tem kanban? Marca a caixa sozinha. */
export function temKanban(repo: Repo, obterRepo: (id: string) => Repo, disco: DiscoKanban = discoKanban): boolean {
  try {
    return localDoKanban(repoDoKanban(repo, obterRepo).caminho, disco.existe).existe
  } catch {
    return false
  }
}

/**
 * O agente salvou num projeto dentro de uma pasta que nao e projeto: o kanban nasce la (A16), ou
 * na raiz do repositorio dele, se ja nao tem um (A22). Devolve a pasta onde nasceu; null = nada novo.
 */
export function kanbanNaPastaDoProjeto(pasta: string, disco: DiscoKanban = discoKanban): string | null {
  try {
    const local = localDoKanban(pasta, disco.existe)
    if (local.existe) return null
    return garantirKanban(local.pasta, basename(local.pasta), disco).criado ? local.pasta : null
  } catch (e) {
    log('warn', `kanban: não deu para criar em ${pasta}: ${e instanceof Error ? e.message : String(e)}`)
    return null
  }
}
