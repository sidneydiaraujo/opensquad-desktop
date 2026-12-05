import { z } from 'zod'
import type { Op } from '../../shared/blocos/ops'
import { IPC } from '../../shared/ipc'
import type { Nota } from '../../shared/model'
import { discoReal } from '../blocos/arquivo'
import { SchemaOps } from '../blocos/esquema'
import { criarServicoBlocos } from '../blocos/servico'
import { handle } from '../ipc'
import { log } from '../log'
import { enviarParaJanelas } from '../montar/janelas'

/** Blocos do espaco de planejamento (F1): `blocos:listar` e `blocos:aplicar`; o aviso `blocos:mudou` leva so as operacoes aceitas. */
/** `notas` le as notas do estado (T26): viram blocos de texto uma vez so (T38.7), sem apagar o estado. */
/** `quadros` da os ids dos quadros do estado: ponta-quadro so vale se ele existe (T39.1). */
export function registrarHandlersBlocos(
  caminho: string,
  notas: () => Nota[],
  quadros: () => string[],
): { despejar(): Promise<void>; temPendencia(): boolean; limparQuadros(): void } {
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
  // quadro tirado antes de o arquivo terminar de ler: o carregar ja limpa no fim
  const limparQuadros = (): void => void carga.then(() => servico.limparQuadros())
  return { despejar: () => servico.despejar(), temPendencia: () => servico.temPendencia(), limparQuadros }
}
