// O painel do kanban de um quadro (Fatia 47, D97): quem o main entrega a `kanban:ler`. Puro: o estado e o disco
// entram por parametro. A tela manda so o id do quadro; o caminho do KANBAN.md nunca sai daqui.
import { join } from 'node:path'
import type { PainelKanban, TerminalDoKanban } from '../../shared/ipcKanban'
import type { Ligacao, Quadro, Repo } from '../../shared/model'
import { normalizarCaminho } from '../repos/sugerir'
import { ARQUIVO_KANBAN, nomeDoCard, repoDoKanban } from './kanban'
import { localDoKanban, type Existe } from './projeto'
import type { LeituraDoKanban } from './rastreador'

export interface DepsPainel {
  quadros: Quadro[]
  ligacoes: Ligacao[]
  obterRepo: (id: string) => Repo
  existe: Existe
  /** O rastreador: le o arquivo, atualiza o historico e passa a segui-lo. */
  ler: (arquivo: string) => LeituraDoKanban
}

/** O KANBAN.md que o quadro usa (o do projeto, A22); null = ainda nao existe, ou o repo do quadro saiu. */
export function arquivoDoKanban(quadro: Quadro, deps: Pick<DepsPainel, 'obterRepo' | 'existe'>): string | null {
  try {
    const projeto = repoDoKanban(deps.obterRepo(quadro.repoId), deps.obterRepo)
    const local = localDoKanban(projeto.caminho, deps.existe)
    return local.existe ? join(local.pasta, ARQUIVO_KANBAN) : null
  } catch {
    return null
  }
}

/**
 * Os terminais da etiqueta: este quadro e os ligados a ele por linha do time (qualquer sentido) que escrevem no
 * mesmo arquivo. Quadro com o kanban desligado nao escreve nele, entao fica de fora.
 */
export function terminaisDoKanban(quadro: Quadro, arquivo: string, deps: DepsPainel): TerminalDoKanban[] {
  const nome = (q: Quadro): string => nomeDoCard(q, deps.obterRepo(q.repoId))
  const vizinhos = new Set(
    deps.ligacoes.flatMap((l) => (l.de === quadro.id ? [l.para] : l.para === quadro.id ? [l.de] : [])),
  )
  const mesmo = normalizarCaminho(arquivo)
  const colegas = deps.quadros.filter((q) => {
    if (q.id === quadro.id || !vizinhos.has(q.id) || q.tipo !== 'agente' || q.kanban === false) return false
    const dele = arquivoDoKanban(q, deps)
    return dele !== null && normalizarCaminho(dele) === mesmo
  })
  return [quadro, ...colegas].map((q) => ({ quadroId: q.id, nome: nome(q) }))
}

export function montarPainel(quadroId: string, deps: DepsPainel): PainelKanban {
  const quadro = deps.quadros.find((q) => q.id === quadroId)
  if (!quadro) throw new Error('Quadro não encontrado')
  const arquivo = arquivoDoKanban(quadro, deps)
  const ligado = quadro.kanban ?? arquivo !== null
  if (arquivo === null) {
    const proprio = { quadroId: quadro.id, nome: nomeDoCard(quadro, deps.obterRepo(quadro.repoId)) }
    return { chave: null, ligado, terminais: [proprio], ativos: [], concluidos: [] }
  }
  const { chave, ativos, concluidos } = deps.ler(arquivo)
  return { chave, ligado, terminais: terminaisDoKanban(quadro, arquivo, deps), ativos, concluidos }
}
