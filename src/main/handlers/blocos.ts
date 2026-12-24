import { clipboard, nativeImage } from 'electron'
import { z } from 'zod'
import type { DocumentoBlocos } from '../../shared/blocos'
import type { Op } from '../../shared/blocos/ops'
import { MAIOR_PEDIDO } from '../../shared/blocos/contexto'
import { IPC } from '../../shared/ipc'
import { IPC_BLOCOS_COPIAR_IMAGEM, IPC_BLOCOS_ENVIAR, MAIOR_PNG, type RespostaAplicar } from '../../shared/ipcBlocos'
import type { Nota, Quadro } from '../../shared/model'
import { discoReal } from '../blocos/arquivo'
import { ligarBlocoAoAgente } from '../blocos/abrir'
import { enviarBlocos, type DepsEnviar } from '../blocos/enviar'
import { SchemaOps } from '../blocos/esquema'
import { criarServicoBlocos } from '../blocos/servico'
import { handle } from '../ipc'
import { log } from '../log'
import { enviarParaJanelas } from '../montar/janelas'

/** Blocos do espaco de planejamento (F1): `blocos:listar` e `blocos:aplicar`; o aviso `blocos:mudou` leva so as operacoes aceitas. */
/** `notas` le as notas do estado (T26): viram blocos de texto uma vez so (T38.7), sem apagar o estado. */
/** `quadros` da os ids dos quadros do estado: ponta-quadro so vale se ele existe (T39.1). */
/** `envio` diz quem e cada quadro e como a mensagem chega nele (T40.2); o documento vem do servico daqui. */
export function registrarHandlersBlocos(
  caminho: string,
  notas: () => Nota[],
  quadros: () => string[],
  envio: Omit<DepsEnviar, 'doc'>,
): {
  despejar(): Promise<void>
  temPendencia(): boolean
  limparQuadros(): void
  ligarBloco(blocoId: string, quadro: Quadro): Promise<string | null>
  /** Resolve quando o arquivo terminou de ler: o que as ferramentas do agente usam (T42.4). */
  acesso: Promise<{ doc(): DocumentoBlocos; aplicar(ops: Op[]): RespostaAplicar }>
} {
  const servico = criarServicoBlocos({
    disco: discoReal(caminho),
    avisar: (ops: Op[]) => enviarParaJanelas(IPC.blocosMudou, { ops }),
    notas,
    quadros,
  })
  // a janela pode pedir antes de o arquivo terminar de ler: os dois canais esperam a carga
  const carga = servico.carregar().catch((erro: unknown) => {
    log('warn', 'blocos: a leitura falhou; segue vazio', erro)
    return { aviso: null }
  })
  handle(IPC.blocosListar, z.object({}), async () => {
    const { aviso } = await carga
    return { ...servico.listar(), aviso }
  })
  handle(IPC.blocosAplicar, z.object({ ops: SchemaOps }), async ({ ops }) => {
    await carga
    return servico.aplicar(ops as Op[])
  })
  // a tela manda so ids e a frase; conta, provedor e terminal vem do quadro salvo
  const SchemaEnviar = z.object({
    blocoIds: z.array(z.string().min(1).max(100)).min(1).max(500),
    quadroIds: z.array(z.string().min(1).max(100)).min(1).max(20),
    pedido: z.string().max(MAIOR_PEDIDO).optional(),
  })
  handle(IPC_BLOCOS_ENVIAR, SchemaEnviar, async (pedido) => {
    await carga
    return enviarBlocos({ ...envio, doc: () => servico.listar().doc }, pedido)
  })
  // so escreve, e so imagem: nada da area de transferencia volta para a tela por aqui
  handle(IPC_BLOCOS_COPIAR_IMAGEM, z.object({ png: z.instanceof(Uint8Array).refine((p) => p.byteLength <= MAIOR_PNG) }), ({ png }) => {
    const imagem = nativeImage.createFromBuffer(Buffer.from(png))
    if (imagem.isEmpty()) return false
    clipboard.writeImage(imagem)
    return true
  })
  // quadro tirado antes de o arquivo terminar de ler: o carregar ja limpa no fim
  const limparQuadros = (): void => void carga.then(() => servico.limparQuadros())
  // "Abrir agente" de um bloco (T40.4): o handler de quadros chama depois de criar o quadro
  const ligarBloco = async (blocoId: string, quadro: Quadro): Promise<string | null> => {
    await carga
    const deps = { doc: () => servico.listar().doc, aplicar: servico.aplicar, provedor: envio.provedor, enfileirar: envio.enfileirar }
    return ligarBlocoAoAgente(deps, blocoId, quadro)
  }
  const acesso = carga.then(() => ({ doc: () => servico.listar().doc, aplicar: (ops: Op[]) => servico.aplicar(ops) }))
  return { despejar: () => servico.despejar(), temPendencia: () => servico.temPendencia(), limparQuadros, ligarBloco, acesso }
}
