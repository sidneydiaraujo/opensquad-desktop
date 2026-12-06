// Quem e cada quadro e como a mensagem dos blocos chega nele (F4, T40.2). So as pecas que o envio usa,
// nao o contexto inteiro: o quadro salvo, a conta dele, o terminal e a fila do time.
import { digitarMensagem } from '../../shared/digitar'
import type { DepsEnviar } from '../blocos/enviar'
import type { Contexto } from '../contexto'

const esperar = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

export function envioDeBlocos(c: Pick<Contexto, 'quadros' | 'perfis' | 'terminais' | 'mensagens'>): Omit<DepsEnviar, 'doc'> {
  return {
    quadro: (id) => c.quadros.listar().find((q) => q.id === id) ?? null,
    provedor: (perfilId) => c.perfis.detectados().find((p) => p.id === perfilId)?.provedor ?? null,
    aberto: (id) => c.terminais.estaAberto(id),
    enfileirar: (id, texto) => c.mensagens.enfileirar(id, texto),
    // o texto passa por montarEnvio (semControles) dentro de digitarMensagem
    digitar: (id, texto) => digitarMensagem({ escrever: (dados) => c.terminais.escrever(id, dados), esperar }, texto),
  }
}
