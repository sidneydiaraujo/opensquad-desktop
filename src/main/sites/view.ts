// A view do quadro de site (CG-D, D91): o UNICO lugar onde um site de fora entra no app. Parte mais sensivel
// do Mãozinha, entao so isto e permitido (D91; mudou aqui, o security-reviewer revisa de novo):
//  - a view e do main (`WebContentsView`), sem preload: a pagina nao tem `window.lousa` nem Node;
//  - sandbox, contextIsolation, sem nodeIntegration, sem `<webview>`: `secureWebPreferences` inteiro;
//  - uma sessao propria por site + apelido (`persist:site-<qual>-<conta>`), nunca a do Mãozinha;
//  - nenhuma permissao (camera, microfone, notificacao, USB...), nenhum download;
//  - o quadro principal so navega para a lista fechada de lista.ts; o resto vai para o navegador do sistema;
//  - o main nunca le a pagina nem injeta script nela (sem executeJavaScript, insertCSS, cookies).
import { app, BrowserWindow, shell, WebContentsView, type Session } from 'electron'
import type { EventoSite, RetanguloSite, SituacaoSite } from '../../shared/ipcSite'
import type { QuadroSite } from '../../shared/model'
import { secureWebPreferences } from '../security'
import { log } from '../log'
import { particaoDoSite } from './conta'
import { decidirJanelaNova, decidirNavegacao, inicioDoSite, linkParaFora, podeAbrirFora, urlPermitida } from './lista'
import type { DepsServicoSites, ViewDeSite } from './servico'
import { userAgentLimpo } from './userAgent'

export interface OpcoesViews {
  /** A janela principal (null antes de abrir ou depois de fechar). */
  janela(): BrowserWindow | null
  /** Evento para a tela (so o dado). */
  emitir(evento: EventoSite): void
  /** Origem da pagina de prova (`siteDeProva`); null fora de prova. */
  extra: string | null
}

const ERRO_CANCELADO = -3 // ERR_ABORTED: a navegacao que nos mesmos paramos

/** Sessoes ja configuradas nesta execucao: as permissoes valem uma vez por particao. */
const configuradas = new Set<string>()

/** Nega tudo que o navegador pediria ao usuario e deixa o user agent com cara de navegador comum. */
function protegerSessao(particao: string, sessao: Session): void {
  if (configuradas.has(particao)) return
  configuradas.add(particao)
  sessao.setPermissionRequestHandler((_conteudo, _permissao, responder) => responder(false))
  sessao.setPermissionCheckHandler(() => false)
  sessao.setDevicePermissionHandler(() => false)
  sessao.on('will-download', (evento) => evento.preventDefault())
  sessao.setUserAgent(userAgentLimpo(sessao.getUserAgent(), app.getName()))
}


/** A `WebContentsView` de um quadro de site, atras da interface que o servico conhece. */
export class ViewReal implements ViewDeSite {
  readonly view: WebContentsView
  private situacao: SituacaoSite = 'carregando'
  private falhou = false
  private ultimoForaMs: number | null = null

  constructor(
    private readonly site: QuadroSite,
    private readonly opcoes: OpcoesViews,
  ) {
    const particao = particaoDoSite(site.qual, site.conta)
    // SEM preload: a pagina de fora nunca enxerga a ponte do Mãozinha
    this.view = new WebContentsView({ webPreferences: { ...secureWebPreferences, partition: particao } })
    const wc = this.view.webContents
    protegerSessao(particao, wc.session)
    wc.setUserAgent(wc.session.getUserAgent())
    this.vigiarNavegacao()
    this.avisarEstado()
    const inicio = inicioDoSite(site.qual, opcoes.extra)
    if (!urlPermitida(inicio, site.qual, opcoes.extra)) return // nunca acontece com a lista de lista.ts
    wc.loadURL(inicio).catch(() => undefined) // a falha chega por did-fail-load
  }

  private vigiarNavegacao(): void {
    const { qual } = this.site
    const { extra } = this.opcoes
    const wc = this.view.webContents
    wc.setWindowOpenHandler(({ url }) => {
      const que = decidirJanelaNova(url, qual, extra)
      if (que === 'carregar-aqui') setImmediate(() => !wc.isDestroyed() && wc.loadURL(url).catch(() => undefined))
      else if (que === 'abrir-fora') this.abrirNoNavegador(url)
      return { action: 'deny' } // nunca abre janela nova
    })
    type Navegacao = { url: string; isMainFrame: boolean; preventDefault(): void }
    // redirect do servidor nao e clique de ninguem: para, mas nunca abre fora (revisao de seguranca M1)
    const navegando = (podeAbrir: boolean) => (d: Navegacao): void => {
      if (!d.isMainFrame) return
      const que = decidirNavegacao(d.url, qual, extra)
      if (que === 'deixar') return
      d.preventDefault()
      if (que === 'parar-e-abrir-fora' && podeAbrir) this.abrirNoNavegador(d.url)
      this.dizer('fora-da-lista')
    }
    wc.on('will-navigate', navegando(true))
    wc.on('will-redirect', navegando(false))
    wc.on('will-frame-navigate', navegando(true))
    wc.on('will-attach-webview', (evento) => evento.preventDefault())
  }

  private avisarEstado(): void {
    const wc = this.view.webContents
    wc.on('did-start-loading', () => {
      this.falhou = false
      this.dizer('carregando')
    })
    wc.on('did-stop-loading', () => {
      if (!this.falhou) this.dizer('pronto')
    })
    wc.on('did-fail-load', (_evento, codigo, ...resto) => {
      const principal = resto[2] // (descricao, url, quadro principal)
      if (!principal || codigo === ERRO_CANCELADO) return
      this.falhou = true
      this.dizer('erro')
    })
    wc.on('page-title-updated', () => this.dizer(this.situacao))
    // o Chromium guarda o zoom por site: ao mudar de origem (login) ele volta ao padrao, e a tela nao reenvia o mesmo zoom
    wc.on('did-navigate', () => this.aplicarZoom())
    wc.on('dom-ready', () => this.aplicarZoom())
  }

  /** No maximo um link a cada 2 s vai ao navegador do sistema; o resto fica no registro. */
  private abrirNoNavegador(url: string): void {
    const link = linkParaFora(url)
    const agora = Date.now()
    if (!link || !podeAbrirFora(agora, this.ultimoForaMs)) {
      log('warn', 'site: link para fora ignorado (repetido ou fora de http/https)')
      return
    }
    this.ultimoForaMs = agora
    // em prova nunca abre o navegador de verdade (a prova so confere o evento `fora-da-lista`)
    if (this.opcoes.extra) {
      log('info', 'site: abriria fora (prova)', link)
      return
    }
    shell.openExternal(link).catch((erro: unknown) => log('warn', 'site: nao abriu o link fora', erro))
  }

  private dizer(situacao: SituacaoSite): void {
    this.situacao = situacao
    const wc = this.view.webContents
    if (wc.isDestroyed()) return
    this.opcoes.emitir({ id: this.site.id, situacao, titulo: wc.getTitle() || null })
  }

  // O que ja foi dito ao Electron (CG-D2c): repetir o mesmo valor so gasta IPC e layout nativo, entao nao se repete.
  private ultimoBounds: RetanguloSite | null = null
  private ultimoZoom: number | null = null
  private ultimoVisivel: boolean | null = null

  definirBounds(r: RetanguloSite): void {
    const u = this.ultimoBounds
    if (u && u.x === r.x && u.y === r.y && u.largura === r.largura && u.altura === r.altura) return
    this.ultimoBounds = { ...r }
    this.view.setBounds({ x: r.x, y: r.y, width: r.largura, height: r.altura })
  }

  definirZoom(zoom: number): void {
    if (zoom === this.ultimoZoom) return
    this.ultimoZoom = zoom
    this.aplicarZoom()
  }

  private aplicarZoom(): void {
    const wc = this.view.webContents
    if (this.ultimoZoom !== null && !wc.isDestroyed()) wc.setZoomFactor(this.ultimoZoom)
  }

  definirVisivel(visivel: boolean): void {
    if (visivel === this.ultimoVisivel) return
    this.ultimoVisivel = visivel
    this.view.setVisible(visivel)
  }

  recarregar(): void {
    const wc = this.view.webContents
    if (!wc.isDestroyed()) wc.reload()
  }
}

/** As tres dependencias do `ServicoSites` que tocam o Electron: criar, por na janela e tirar/fechar. */
export function depsDeView(opcoes: OpcoesViews): Pick<DepsServicoSites, 'criarView' | 'adicionar' | 'tirar'> {
  return {
    criarView: (site) => new ViewReal(site, opcoes),
    adicionar: (view) => {
      const janela = opcoes.janela()
      if (!(view instanceof ViewReal) || !janela || janela.isDestroyed()) return false
      janela.contentView.addChildView(view.view)
      return true
    },
    tirar: (view) => {
      if (!(view instanceof ViewReal)) return
      const janela = opcoes.janela()
      if (janela && !janela.isDestroyed()) janela.contentView.removeChildView(view.view)
      if (!view.view.webContents.isDestroyed()) view.view.webContents.close()
    },
  }
}
