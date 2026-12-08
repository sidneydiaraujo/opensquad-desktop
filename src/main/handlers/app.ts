import { app, BrowserWindow, clipboard, shell } from 'electron'
import { writeFileSync } from 'node:fs'
import { z } from 'zod'
import { IPC, type AppInfo } from '../../shared/ipc'
import { handle } from '../ipc'
import { EsquemaAparenciaJanela, fundoDaJanela, textoDaAparenciaJanela } from '../janela/aparenciaJanela'
import { log } from '../log'

const LIMITE_TEXTO = 5_000_000

/**
 * `pastaDosRegistros` = onde o arquivo de registros fica (T8.6); `arquivoDaAparencia` = onde o tema da
 * tela fica guardado para a janela nascer na cor certa (F1b, na pasta de dados do app).
 */
export function registrarHandlersApp(pastaDosRegistros: string, arquivoDaAparencia: string): void {
  handle(
    IPC.appInfo,
    z.undefined(),
    (): AppInfo => ({
      version: app.getVersion(),
      electron: process.versions.electron ?? '',
      platform: process.platform,
    }),
  )
  // Copiar e colar do terminal (T8.3): so texto, com teto para nao travar a janela
  handle(IPC.appCopiar, z.object({ texto: z.string().max(LIMITE_TEXTO) }), ({ texto }) => clipboard.writeText(texto))
  handle(IPC.appColar, z.undefined(), () => clipboard.readText().slice(0, LIMITE_TEXTO))
  // Print na area (T16.1): o Windows anuncia o bitmap como image/png. So diz sim ou nao.
  handle(IPC.appTemImagem, z.undefined(), () => clipboard.availableFormats().some((f) => f.startsWith('image/')))
  handle(IPC.appErroDaTela, z.object({ mensagem: z.string().max(4000) }), ({ mensagem }) =>
    log('error', `erro na tela: ${mensagem}`),
  )
  handle(IPC.appAbrirRegistros, z.undefined(), async () => {
    const falha = await shell.openPath(pastaDosRegistros)
    if (falha) throw new Error(`Não abriu a pasta de registros: ${falha}`)
  })
  // Tema da tela (F1b): a tela so manda o nome; a cor vem daqui. Fica gravado para a proxima abertura.
  handle(IPC.appAparenciaJanela, EsquemaAparenciaJanela, ({ tema }) => {
    for (const janela of BrowserWindow.getAllWindows()) janela.setBackgroundColor(fundoDaJanela(tema))
    try {
      writeFileSync(arquivoDaAparencia, textoDaAparenciaJanela(tema))
    } catch (erro) {
      log('warn', 'não guardou o tema da janela', erro)
    }
  })
}
