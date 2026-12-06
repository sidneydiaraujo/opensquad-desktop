import { z } from 'zod'
import { IPC } from '../../shared/ipc'
import { handle } from '../ipc'
import type { Quadro } from '../../shared/model'
import type { ServicoPerfis } from '../perfis/servico'
import type { ServicoQuadros } from '../quadros/servico'
import type { ServicoRepos } from '../repos/servico'
import type { ApresentadorTime } from '../time/apresentar'

const Criar = z.object({
  repoId: z.string().min(1),
  tipo: z.enum(['terminal', 'agente']),
  perfilId: z.string().min(1),
  posicao: z.object({ x: z.number().finite(), y: z.number().finite() }).optional(),
  separado: z.boolean().optional(),
  kanban: z.boolean().optional(),
  blocoOrigem: z.string().min(1).max(100).optional(),
})
const CriarLivre = z.object({
  tipo: z.enum(['terminal', 'agente']),
  perfilId: z.string().min(1),
  posicao: z.object({ x: z.number().finite(), y: z.number().finite() }).optional(),
  kanban: z.boolean().optional(),
  blocoOrigem: z.string().min(1).max(100).optional(),
})
const Remover = z.object({ quadroId: z.string().min(1) })
const TrocarConta = z.object({ quadroId: z.string().min(1), perfilId: z.string().min(1) })
const DefinirPapel = z.object({ quadroId: z.string().min(1), papel: z.string().max(200) })

/** Liga o bloco ao agente recem-criado (T40.4) e devolve o aviso para o topo da lousa. */
export type AbrirDoBloco = (blocoId: string, quadro: Quadro) => Promise<string | null>

/** `time.mudou()`: fechar, trocar a conta ou dar papel muda o que o time ouve (T29.1). */
export function registrarHandlersQuadros(
  quadros: ServicoQuadros,
  time: Pick<ApresentadorTime, 'mudou'>,
  pastas: { perfis: Pick<ServicoPerfis, 'obter'>; repos: Pick<ServicoRepos, 'adicionar'> },
  abrirDoBloco?: AbrirDoBloco,
): void {
  const eAvisa = <T>(feito: T): T => {
    time.mudou()
    return feito
  }
  // blocoOrigem e so um id: conta, pasta e comando seguem como sempre; so agente leva a linha e a tarefa
  const comBloco = async <T extends { quadro: Quadro }>(criado: T, blocoOrigem?: string): Promise<T & { aviso?: string }> => {
    if (!blocoOrigem || !abrirDoBloco || criado.quadro.tipo !== 'agente') return criado
    const aviso = await abrirDoBloco(blocoOrigem, criado.quadro)
    return aviso ? { ...criado, aviso } : criado
  }
  handle(IPC.quadrosCriar, Criar, async ({ repoId, tipo, perfilId, posicao, separado, kanban, blocoOrigem }) => {
    const criado = separado
      ? await quadros.criarEmCopia(repoId, tipo, perfilId, posicao)
      : { quadro: quadros.criar(repoId, tipo, perfilId, posicao), repo: null }
    // a escolha da caixa "Kanban do projeto" (A22); o agente ainda nao abriu, entao vale ja na abertura
    const final = kanban === undefined ? criado : { ...criado, quadro: quadros.definirKanban(criado.quadro.id, kanban) }
    return comBloco(final, blocoOrigem)
  })
  // D65: o main acha a pasta livre da conta; a tela so manda a conta
  handle(IPC.quadrosCriarLivre, CriarLivre, ({ tipo, perfilId, posicao, kanban, blocoOrigem }) => {
    const { pastaLivre } = pastas.perfis.obter(perfilId)
    if (!pastaLivre) throw new Error('Esta conta ainda não tem pasta livre: escolha uma na engrenagem, no cartão da conta.')
    const repo = pastas.repos.adicionar(pastaLivre, perfilId)
    const quadro = quadros.criar(repo.id, tipo, perfilId, posicao)
    return comBloco({ quadro: kanban === undefined ? quadro : quadros.definirKanban(quadro.id, kanban), repo }, blocoOrigem)
  })
  handle(IPC.quadrosRemover, Remover, async ({ quadroId }) => eAvisa(await quadros.remover(quadroId)))
  handle(IPC.quadrosTrocarConta, TrocarConta, async ({ quadroId, perfilId }) =>
    eAvisa(await quadros.trocarConta(quadroId, perfilId)),
  )
  handle(IPC.quadrosDefinirPapel, DefinirPapel, ({ quadroId, papel }) => eAvisa(quadros.definirPapel(quadroId, papel)))
}
