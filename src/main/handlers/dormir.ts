// Por um quadro para dormir na hora (D112): a tela manda so o id; aqui se confere que o quadro existe. Vale para agente
// (volta na mesma conversa) e terminal comum (volta vazio na mesma pasta); quem pergunta antes e a tela.
import { z } from 'zod'
import { IPC } from '../../shared/ipc'
import type { Contexto } from '../contexto'
import { handle } from '../ipc'

const DoQuadro = z.object({ quadroId: z.string().min(1).max(80) })

export function registrarHandlerDormir({ quadros }: Pick<Contexto, 'quadros'>, adormecer: (quadroId: string, porque: string) => void): void {
  handle(IPC.agentesDormir, DoQuadro, ({ quadroId }) => {
    const quadro = quadros.obter(quadroId) // lanca se nao existe
    if (!quadro.dormindo) adormecer(quadro.id, 'o usuário pediu')
  })
}
