// O esquema `previa://` no Electron (D116). As regras do que se entrega sao de previa.ts.
import { app, protocol, shell, type WebContents } from 'electron'
import { readFile } from 'node:fs/promises'
import { ESQUEMA_PREVIA } from '../../shared/previa'
import { log } from '../log'
import { linkParaFora, podeAbrirFora } from '../sites/lista'
import { discoReal } from './disco'
import { navegacaoDaPrevia, responderPrevia, type Profundidade } from './previa'
import type { ServicoArquivos } from './servico'

/** Tem de rodar antes do app ficar pronto. Sem `supportFetchAPI`: a pagina carrega os arquivos dela, mas nao os le por fetch. */
export function declararPrevia(): void {
  protocol.registerSchemesAsPrivileged([{ scheme: ESQUEMA_PREVIA, privileges: { standard: true, secure: true, supportFetchAPI: false } }])
}

export function registrarPrevia(arquivos: Pick<ServicoArquivos, 'caminhoConferido'>): void {
  const deps = { caminho: arquivos.caminhoConferido.bind(arquivos), tamanho: discoReal.tamanho, ler: (c: string) => readFile(c) }
  void app.whenReady().then(() => protocol.handle(ESQUEMA_PREVIA, (pedido) => responderPrevia(pedido.url, deps)))
}

/** O link clicado numa pagina do leitor abre no navegador: um a cada 2 s, para um script em laco nao abrir cem abas. */
function abridorDeLinks(deVerdade: boolean): (url: string) => void {
  let ultimo: number | null = null
  return (url) => {
    const link = linkParaFora(url)
    const agora = Date.now()
    if (!link || !podeAbrirFora(agora, ultimo)) return
    ultimo = agora
    if (!deVerdade) return log('info', 'prévia: abriria fora (prova)')
    shell.openExternal(link).catch((erro: unknown) => log('warn', 'prévia: não abriu o link fora', erro))
  }
}

/** Navegacao da janela: `ehDoApp` diz o que a tela pode carregar; o resto so vale para os quadros da previa. */
export function vigiarNavegacao(conteudo: WebContents, ehDoApp: (url: string) => boolean, abrirDeVerdade: boolean): void {
  const abrirFora = abridorDeLinks(abrirDeVerdade)
  conteudo.setWindowOpenHandler(({ url }) => {
    abrirFora(url)
    return { action: 'deny' }
  })
  // vale tambem para link ou arquivo solto na janela e para frames (R2.7)
  conteudo.on('will-frame-navigate', (evento) => {
    const pai = evento.frame?.parent
    const nivel: Profundidade = evento.isMainFrame || !pai ? 0 : pai.parent ? 2 : 1
    if (nivel === 0 && ehDoApp(evento.url)) return
    const que = navegacaoDaPrevia(evento.url, nivel)
    if (que === 'deixar') return
    evento.preventDefault()
    if (que === 'fora') abrirFora(evento.url)
    else log('warn', `navegação recusada: ${evento.url.slice(0, 200)}`)
  })
}
