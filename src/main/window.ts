import { BrowserWindow, screen } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fundoDaJanela, lerTemaDaJanela } from './janela/aparenciaJanela'
import { cabeNaTela, estadoDe, lerEstadoJanela, type EstadoJanela } from './janela/estadoJanela'
import { log } from './log'
import { ARQUIVO_DA_TELA, paginaDoApp } from './paginaDoApp'
import { isTrustedUrl, secureWebPreferences } from './security'

interface Opcoes {
  mostrar: boolean
  /** Arquivo onde a janela guarda tamanho e posicao (T8.7); ausente no smoke. */
  lembrarEm?: string
  /** Arquivo com o tema da tela (F1b): a janela nasce na cor de fundo dele; ausente no smoke (claro). */
  aparenciaEm?: string
  /** Rodada de prova (T15.2): terminais no desenho normal, que deixa o texto no HTML. */
  desenho?: 'dom'
}

/** O salvo, se o arquivo existe e a janela ainda cabe numa tela ligada. */
function estadoSalvo(caminho: string | undefined): EstadoJanela | null {
  if (!caminho) return null
  let texto: string
  try {
    texto = readFileSync(caminho, 'utf8')
  } catch {
    return null // primeira abertura
  }
  const salvo = lerEstadoJanela(texto)
  const telas = screen.getAllDisplays().map((d) => d.workArea)
  return salvo && cabeNaTela(salvo, telas) ? salvo : null
}

/** Cor de fundo da janela: a do tema guardado (claro se nao ha arquivo), para nao piscar na cor errada. */
function fundoSalvo(caminho: string | undefined): string {
  let texto: string | null = null
  if (caminho) {
    try {
      texto = readFileSync(caminho, 'utf8')
    } catch {
      // primeira abertura: claro
    }
  }
  return fundoDaJanela(lerTemaDaJanela(texto))
}

/** Ao fechar, guarda a caixa "normal" (a de antes de maximizar) e se estava maximizada. */
function lembrarAoFechar(janela: BrowserWindow, caminho: string): void {
  janela.on('close', () => {
    try {
      writeFileSync(caminho, JSON.stringify(estadoDe(janela.getNormalBounds(), janela.isMaximized())))
    } catch (erro) {
      log('warn', 'não guardou o tamanho da janela', erro)
    }
  })
}

export function criarJanelaPrincipal(opcoes: Opcoes): BrowserWindow {
  const salvo = estadoSalvo(opcoes.lembrarEm)
  const janela = new BrowserWindow({
    ...(salvo ? { x: salvo.x, y: salvo.y, width: salvo.largura, height: salvo.altura } : { width: 1400, height: 900 }),
    show: false,
    title: 'Mãozinha',
    backgroundColor: fundoSalvo(opcoes.aparenciaEm),
    autoHideMenuBar: true,
    webPreferences: { ...secureWebPreferences, preload: join(__dirname, '../preload/index.js') },
  })

  const pagina = paginaDoApp()
  const devUrl = pagina.dev
  janela.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  // vale tambem para link ou arquivo solto na janela e para frames (R2.7)
  janela.webContents.on('will-frame-navigate', (evento) => {
    if (!isTrustedUrl(evento.url, pagina)) {
      log('warn', `navegação recusada: ${evento.url.slice(0, 200)}`)
      evento.preventDefault()
    }
  })
  // Fatia 50: a tela branca deixa rastro no registro do dia
  janela.on('unresponsive', () => log('warn', 'a tela parou de responder'))
  janela.on('responsive', () => log('info', 'a tela voltou a responder'))
  janela.webContents.on('render-process-gone', (_e, d) => log('error', `o processo da tela caiu: ${d.reason} (código ${d.exitCode})`))
  if (opcoes.lembrarEm) lembrarAoFechar(janela, opcoes.lembrarEm)
  if (opcoes.mostrar) {
    janela.once('ready-to-show', () => {
      if (salvo?.maximizada) janela.maximize()
      janela.show()
    })
  }

  const query: Record<string, string> = opcoes.desenho ? { desenho: opcoes.desenho } : {}
  if (devUrl) void janela.loadURL(opcoes.desenho ? `${devUrl}?desenho=${opcoes.desenho}` : devUrl)
  else void janela.loadFile(ARQUIVO_DA_TELA, { query })
  return janela
}
