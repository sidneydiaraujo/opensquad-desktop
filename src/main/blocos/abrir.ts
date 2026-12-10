// "Abrir agente" a partir de um bloco (F4, T40.4): o quadro ja foi criado pelo handler (conta, pasta e comando
// como sempre); aqui so entram a linha bloco -> agente e, no Claude, a tarefa na fila (sai quando ele ficar pronto).
import type { DocumentoBlocos } from '../../shared/blocos'
import { conectorPadrao } from '../../shared/blocos/conector'
import { contextoDaSelecao } from '../../shared/blocos/contexto'
import { novoIdBloco } from '../../shared/blocos'
import type { Op } from '../../shared/blocos/ops'
import type { RespostaAplicar } from '../../shared/ipcBlocos'
import { ehClaude, NOME_DO_PROVEDOR, type Provedor, type Quadro } from '../../shared/model'
import { avisoGrande, juntarAvisos } from './enviar'

export interface DepsAbrir {
  doc(): DocumentoBlocos
  /** O servico de blocos: a tela recebe a op pelo `aoMudar`, como qualquer outra. */
  aplicar(ops: Op[]): RespostaAplicar
  provedor(perfilId: string): Provedor | null
  /** FilaMensagens (Claude): digita quando ele ficar pronto. */
  enfileirar(quadroId: string, texto: string): Promise<void>
}

export const AVISO_BLOCO_SAIU = 'O bloco saiu da lousa; o agente abriu sem tarefa.'
/** Fora do Claude (Codex, OpenCode) a tarefa nao entra na fila: so vai com o terminal aberto, pelo Mandar ao agente. */
export const avisoAbrirSemFila = (provedor: Provedor): string =>
  `No ${NOME_DO_PROVEDOR[provedor]} a tarefa não vai sozinha: quando ele abrir, selecione o bloco e use Mandar ao agente.`
export const AVISO_CODEX_ABRIR = avisoAbrirSemFila('codex')

/** Devolve a frase para o topo da lousa, ou null se a linha e a tarefa foram. */
export async function ligarBlocoAoAgente(deps: DepsAbrir, blocoId: string, quadro: Quadro): Promise<string | null> {
  const doc = deps.doc()
  if (!doc.blocos.some((b) => b.id === blocoId)) return AVISO_BLOCO_SAIU
  const conector = conectorPadrao(novoIdBloco(), { tipo: 'bloco', id: blocoId }, { tipo: 'quadro', id: quadro.id })
  const ligado = deps.aplicar([{ op: 'ligar', conector: { ...conector, rotulo: 'contexto' } }])
  const avisos = ligado.aviso ? [ligado.aviso] : []
  const provedor = deps.provedor(quadro.perfilId)
  if (provedor === null) return juntarAvisos(avisos)
  if (!ehClaude(provedor)) return juntarAvisos([...avisos, avisoAbrirSemFila(provedor)])
  const contexto = contextoDaSelecao(doc, [blocoId])
  if (contexto.ok) await deps.enfileirar(quadro.id, contexto.texto)
  else avisos.push(avisoGrande(contexto.blocos, contexto.letras))
  return juntarAvisos(avisos)
}
