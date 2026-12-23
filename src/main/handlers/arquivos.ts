import { shell } from 'electron'
import { z } from 'zod'
import { MAXIMO_DE_CITADOS, MAXIMO_DE_PASTAS_CITADAS } from '../../shared/citado'
import { IPC } from '../../shared/ipc'
import { buscarArquivos } from '../arquivos/busca'
import { linkPermitido } from '../arquivos/regras'
import type { Contexto } from '../contexto'
import { handle } from '../ipc'

// Caminho sempre relativo ao repo; o ServicoArquivos confere que fica dentro dele.
const Alvo = z.object({ repoId: z.string().min(1), relativo: z.string().max(1024) })
const Link = z.object({ url: z.string().min(1).max(2048) })
// Pastas abertas na arvore + a do leitor (D17); o teto so protege de um pedido absurdo.
const Vigiar = z.object({ pastas: z.array(Alvo).max(500) })
// Texto que o agente citou no terminal: o main procura so nas pastas salvas (citados.ts)
const Texto = z.string().max(1024)
const Citados = z.object({
  repoIds: z.array(z.string().min(1)).max(4),
  textos: z.array(Texto).max(MAXIMO_DE_CITADOS),
  pastas: z.array(Texto).max(MAXIMO_DE_PASTAS_CITADAS),
})
const Buscar = z.object({ texto: z.string().max(200) })

type Servicos = Pick<Contexto, 'arquivos' | 'vigia' | 'repos' | 'indice' | 'citados'>

export function registrarHandlersArquivos({ arquivos, vigia, repos, indice, citados }: Servicos): void {
  handle(IPC.arquivosListar, Alvo, ({ repoId, relativo }) => arquivos.listar(repoId, relativo))
  handle(IPC.arquivosResolver, Citados, ({ repoIds, textos, pastas }) => citados.achar(repoIds, textos, pastas))
  handle(IPC.arquivosAbrir, Alvo, ({ repoId, relativo }) => arquivos.abrir(repoId, relativo))
  handle(IPC.arquivosLer, Alvo, ({ repoId, relativo }) => arquivos.ler(repoId, relativo))
  handle(IPC.arquivosAbrirFora, Alvo, ({ repoId, relativo }) => arquivos.abrirFora(repoId, relativo))
  handle(IPC.arquivosMostrarNaPasta, Alvo, ({ repoId, relativo }) => arquivos.mostrarNaPasta(repoId, relativo))
  handle(IPC.arquivosAbrirLink, Link, async ({ url }) => {
    const permitido = linkPermitido(url)
    if (!permitido) throw new Error('Só links http ou https abrem no navegador')
    await shell.openExternal(permitido)
  })
  handle(IPC.arquivosVigiar, Vigiar, ({ pastas }) => vigia.sincronizar(pastas, repos.listar()))
  handle(IPC.arquivosBuscar, Buscar, ({ texto }) => buscarArquivos(repos.listar(), texto, indice))
}
