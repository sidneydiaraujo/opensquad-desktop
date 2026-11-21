import { z } from 'zod'
import { IPC } from '../../shared/ipc'
import type { ServicoCompartilhado } from '../compartilhado/servico'
import { handle } from '../ipc'
import type { FichasDePasta } from '../repos/fichas'
import type { ServicoRepos } from '../repos/servico'

const Conta = z.object({ perfilId: z.string().min(1).max(80) })
const Conectar = Conta.extend({ url: z.string().min(1).max(500), ficha: z.string().min(1).nullable() })
const Enviar = Conta.extend({ frase: z.string().max(1000) })

// D68: a tela manda so o id da conta, o endereco digitado (conferido no main) e a frase do commit.
// A pasta escolhida chega como a ficha do seletor (R2.11), nunca como caminho.
export function registrarHandlersCompartilhado(servico: ServicoCompartilhado, fichas: FichasDePasta, repos: ServicoRepos): void {
  handle(IPC.compartilhadoListar, z.undefined(), () => servico.listar())
  handle(IPC.compartilhadoConectar, Conectar, ({ perfilId, url, ficha }) =>
    servico.conectar(perfilId, url, ficha === null ? null : fichas.usar(ficha)),
  )
  handle(IPC.compartilhadoDesconectar, Conta, ({ perfilId }) => servico.desconectar(perfilId, (id) => repos.remover(id)))
  handle(IPC.compartilhadoLer, Conta, ({ perfilId }) => servico.ler(perfilId))
  handle(IPC.compartilhadoAtualizar, Conta, ({ perfilId }) => servico.atualizar(perfilId, true))
  handle(IPC.compartilhadoEnviar, Enviar, ({ perfilId, frase }) => servico.enviar(perfilId, frase))
}
