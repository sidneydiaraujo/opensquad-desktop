import { z } from 'zod'
import { IPC_KANBAN } from '../../shared/ipcKanban'
import type { Contexto } from '../contexto'
import { handle } from '../ipc'
import { discoKanban } from '../kanban/disco'
import { montarPainel } from '../kanban/painel'
import { Rastreador } from '../kanban/rastreador'
import { enviarParaJanelas } from '../montar/janelas'

type Servicos = Pick<Contexto, 'armazem' | 'repos'>

/**
 * `kanban:ler` (Fatia 47, D97): o painel do kanban de um quadro. A tela manda so o id; o main acha o KANBAN.md,
 * le e lembra (rastreador) e avisa com `kanban:mudou { chave }` quando o historico muda.
 * Devolve o rastreador: o index.ts o entrega a quem abre agentes (seguir) e o para ao sair.
 */
export function registrarHandlersKanban(servicos: Servicos, pastaDoHistorico: string): Rastreador {
  const { armazem, repos } = servicos
  const rastreador = new Rastreador(pastaDoHistorico, (chave) => enviarParaJanelas(IPC_KANBAN.mudou, { chave }))
  handle(IPC_KANBAN.ler, z.object({ quadroId: z.string().min(1) }), ({ quadroId }) => {
    const estado = armazem.carregar()
    return montarPainel(quadroId, {
      quadros: estado.quadros,
      ligacoes: estado.ligacoes ?? [],
      obterRepo: (id) => repos.obter(id),
      existe: discoKanban.existe,
      ler: (arquivo) => rastreador.ler(arquivo),
    })
  })
  return rastreador
}
