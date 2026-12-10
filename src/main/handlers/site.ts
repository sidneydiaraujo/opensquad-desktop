import { BrowserWindow } from 'electron'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { IPC_SITE, type RetanguloSite } from '../../shared/ipcSite'
import { SITE_IDS, type QuadroSite } from '../../shared/model'
import type { Armazem } from '../estado/armazem'
import { handle } from '../ipc'
import { enviarParaJanelas } from '../montar/janelas'
import { contaValida } from '../sites/conta'
import { retanguloValido, zoomValido } from '../sites/retangulo'
import { ServicoSites } from '../sites/servico'
import { depsDeView } from '../sites/view'

const Numero = z.number().finite()
const Id = z.object({ id: z.string().min(1).max(100) })
// a tela manda o `qual` (enum) e o apelido; nunca uma URL, um dominio ou uma pasta
const Criar = z.object({
  qual: z.enum(SITE_IDS),
  conta: z.string().refine(contaValida),
  posicao: z.object({ x: Numero.min(-100000).max(100000), y: Numero.min(-100000).max(100000) }).optional(),
})
const Mover = Id.extend({
  caixa: z.object({
    x: Numero.min(-100000).max(100000),
    y: Numero.min(-100000).max(100000),
    largura: Numero.min(50).max(100000),
    altura: Numero.min(50).max(100000),
  }),
})
const Mostrar = Id.extend({
  retangulo: z.custom<RetanguloSite>(retanguloValido),
  zoom: z.number().refine((z) => zoomValido(z) !== null),
})

const janelaPrincipal = (): BrowserWindow | null => BrowserWindow.getAllWindows().find((j) => !j.isDestroyed()) ?? null

/**
 * Quadros de site (CG-D, D91). `prova` e a origem da pagina de prova (`siteDeProva`), null fora de prova.
 * Devolve o servico, para o main fechar as views ao sair.
 */
export function registrarHandlersSite(armazem: Armazem, prova: string | null): ServicoSites {
  const servico = new ServicoSites({
    armazem,
    novoId: randomUUID,
    ...depsDeView({ janela: janelaPrincipal, emitir: (e) => enviarParaJanelas(IPC_SITE.estado, e), extra: prova }),
  })
  handle(IPC_SITE.criar, Criar, ({ qual, conta, posicao }): QuadroSite => servico.criar(qual, conta, posicao))
  handle(IPC_SITE.remover, Id, ({ id }) => servico.remover(id))
  handle(IPC_SITE.mover, Mover, ({ id, caixa }) => servico.mover(id, caixa))
  handle(IPC_SITE.mostrar, Mostrar, ({ id, retangulo, zoom }) => servico.mostrar(id, retangulo, zoom))
  handle(IPC_SITE.esconder, Id, ({ id }) => servico.esconder(id))
  handle(IPC_SITE.dormir, Id, ({ id }) => servico.dormir(id))
  handle(IPC_SITE.recarregar, Id, ({ id }) => servico.recarregar(id))
  return servico
}
