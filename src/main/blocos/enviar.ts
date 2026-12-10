// Mandar blocos ao agente (F4, T40.2): o texto e montado uma vez (contextoDaSelecao) e vai igual para cada
// agente pedido. Claude entra na fila do time (sai quando ele parar); Codex e OpenCode so recebem com o terminal aberto.
// Quem decide conta e provedor e o quadro salvo: a tela manda so ids e a frase.
import type { DocumentoBlocos } from '../../shared/blocos'
import { contextoDaSelecao } from '../../shared/blocos/contexto'
import type { RespostaEnviar } from '../../shared/ipcBlocos'
import { ehClaude, NOME_DO_PROVEDOR, type Provedor, type Quadro } from '../../shared/model'

export interface DepsEnviar {
  doc(): DocumentoBlocos
  quadro(id: string): Quadro | null
  provedor(perfilId: string): Provedor | null
  aberto(quadroId: string): boolean
  /** FilaMensagens (Claude): digita quando ele parar. */
  enfileirar(quadroId: string, texto: string): Promise<void>
  /** digitarMensagem direto no terminal (Codex e OpenCode). false = nada foi digitado. */
  digitar(quadroId: string, texto: string): Promise<boolean>
}

export interface PedidoEnviar {
  blocoIds: string[]
  quadroIds: string[]
  pedido?: string
}

export const AVISO_VAZIO = 'Selecione um bloco.'
export const AVISO_SEM_AGENTE = 'Clique num agente (ou selecione com Ctrl+clique) e mande de novo.'
export const avisoFechado = (provedor: Provedor): string =>
  `O agente ${NOME_DO_PROVEDOR[provedor]} está fechado: abra o terminal dele e mande de novo.`
export const AVISO_CODEX_FECHADO = avisoFechado('codex')
/** O Claude fechado recebe (fila), mas so quando o terminal abrir: sem isto a tela diria "Enviado" e nada chegaria. */
export const AVISO_CLAUDE_FECHADO = 'O agente Claude está fechado: a mensagem chega quando o terminal dele abrir.'

export const avisoGrande = (blocos: number, letras: number): string =>
  `Grande demais para mandar (${blocos} blocos, ${letras} letras): selecione menos.`

/** Dois motivos ou mais viram uma frase so: "A; b." (sem o ponto do meio). */
export function juntarAvisos(avisos: readonly string[]): string | null {
  const unicos = [...new Set(avisos)]
  if (unicos.length === 0) return null
  if (unicos.length === 1) return unicos[0] ?? null
  const semPonto = unicos.map((a, i) => (i === 0 ? a : a.charAt(0).toLowerCase() + a.slice(1)).replace(/\.$/, ''))
  return `${semPonto.join('; ')}.`
}

export async function enviarBlocos(deps: DepsEnviar, pedido: PedidoEnviar): Promise<RespostaEnviar> {
  const contexto = contextoDaSelecao(deps.doc(), pedido.blocoIds, pedido.pedido)
  if (!contexto.ok) {
    const aviso = contexto.motivo === 'vazio' ? AVISO_VAZIO : avisoGrande(contexto.blocos, contexto.letras)
    return { enviados: [], aviso }
  }
  const enviados: string[] = []
  const avisos: string[] = []
  let agentes = 0
  for (const id of new Set(pedido.quadroIds)) {
    const quadro = deps.quadro(id)
    // nao existe ou e terminal comum: ignorado (se nenhum for agente, o aviso abaixo diz o que fazer)
    if (!quadro || quadro.tipo !== 'agente') continue
    const provedor = deps.provedor(quadro.perfilId)
    if (!provedor) continue
    agentes++
    if (ehClaude(provedor)) {
      await deps.enfileirar(id, contexto.texto)
      enviados.push(id)
      if (!deps.aberto(id)) avisos.push(AVISO_CLAUDE_FECHADO)
    } else if (!deps.aberto(id)) {
      avisos.push(avisoFechado(provedor))
    } else if (await deps.digitar(id, contexto.texto)) {
      enviados.push(id)
    }
  }
  if (agentes === 0) avisos.push(AVISO_SEM_AGENTE)
  return { enviados, aviso: juntarAvisos(avisos) }
}
