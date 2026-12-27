import { app, BrowserWindow, session } from 'electron'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { montarHibernacao, RITMO_NORMAL } from './agentes/montarHibernacao'
import { atenderAjudantePty } from './ajudantePty'
import { declararPrevia, registrarPrevia } from './arquivos/registrarPrevia'
import { AvisosDoWindows } from './avisos/notificar'
import { lerCenario, pastaDoSmoke, sonoRapidoNaRodada, usaPastaReal } from './cenario'
import type { Caixa } from '../shared/model'
import { criarContexto, type Contexto } from './contexto'
import { montarAtualizador } from './atualizar/montar'
import { montarCompartilhado } from './compartilhado/montar'
import { apagarPastaVazia, situacaoDaPasta, varrerFantasmas } from './copias/fantasmas'
import { rodarGitReal } from './copias/git'
import { registrarHandlersBlocos } from './handlers/blocos'
import { registrarHandlersAgentes } from './handlers/agentes'
import { registrarHandlersApp } from './handlers/app'
import { registrarHandlersArquivos } from './handlers/arquivos'
import { registrarHandlersCompartilhado } from './handlers/compartilhado'
import { registrarHandlersCopias } from './handlers/copias'
import { registrarHandlerDormir } from './handlers/dormir'
import { registrarHandlersKanban } from './handlers/kanban'
import { registrarHandlersLousa } from './handlers/lousa'
import { registrarHandlersMensagens } from './handlers/mensagens'
import { descarregarArmazenamentoDaTela, registrarHandlersPreferencias } from './handlers/preferencias'
import { registrarHandlersVistas } from './handlers/vistas'
import { registrarHandlersPerfis } from './handlers/perfis'
import { registrarHandlersQuadros } from './handlers/quadros'
import { registrarHandlersRepos } from './handlers/repos'
import { registrarHandlersSite } from './handlers/site'
import { registrarHandlersTerminais } from './handlers/terminais'
import { registrarHandlersTime } from './handlers/time'
import { gravarEm, log } from './log'
import { envioDeBlocos } from './montar/envioDeBlocos'
import { FichasDePasta } from './repos/fichas'
import { linhaDaAbertura, nomeDoPai } from './processoPai'
import { iniciarRegistros } from './registros'
import { siteDeProva } from './sites/lista'
import { iniciarSmoke } from './smoke'
import { criarJanelaPrincipal } from './window'
import { vigiarTravadas } from './travadas'

/** <userData>\logs: com --user-data-dir (testes) os registros vao junto para a pasta de teste. */
const pastaDosRegistros = (): string => join(app.getPath('userData'), 'logs')
/** <userData>\aparencia.json: o tema da tela, para a janela nascer na cor dele (F1b). */
const arquivoDaAparencia = (): string => join(app.getPath('userData'), 'aparencia.json')

/** Arquivo de registros (T8.6): abertura, fechamento, erros do main e da tela. Fora do smoke. */
function ligarRegistros(): void {
  try {
    gravarEm(iniciarRegistros(pastaDosRegistros()))
  } catch (erro) {
    log('warn', 'sem arquivo de registros (segue so no console)', erro)
  }
  log('info', linhaDaAbertura(app.getVersion(), process.versions.electron ?? '', process.ppid, process.argv))
  // quem abriu (Fatia 46): numa segunda linha, para nao atrasar a abertura nem esperar o PowerShell
  void nomeDoPai(process.ppid).then((nome) => log('info', `processo pai: ${nome ?? 'não achei o nome'} (pid ${process.ppid})`))
  process.on('uncaughtExceptionMonitor', (erro) => log('error', 'erro não tratado no main', erro))
  process.on('unhandledRejection', (motivo) => log('error', 'promessa rejeitada no main', motivo))
  app.on('render-process-gone', (_evento, _tela, d) => log('error', `a tela caiu: ${d.reason} (código ${d.exitCode})`))
  app.on('child-process-gone', (_evento, d) => log('error', `processo ${d.type} caiu: ${d.reason}`))
  app.on('will-quit', () => log('info', 'Mãozinha fechou'))
}

/** Registra todos os canais de IPC e garante que os terminais morrem junto com o app. */
function registrarCanais(): void {
  const contexto: Contexto = criarContexto()
  // R3.16: copias cuja pasta sumiu saem da lista antes da janela ler o estado
  varrerFantasmas({
    armazem: contexto.armazem,
    git: rodarGitReal,
    situacao: situacaoDaPasta,
    apagarPastaVazia,
    log: (m) => log('info', m),
  }).catch((erro: unknown) => log('warn', 'a limpeza das cópias sem pasta parou', erro))
  registrarHandlersApp(pastaDosRegistros(), arquivoDaAparencia())
  // uma ficha do seletor de pasta serve para adicionar a pasta ou para a pasta livre da conta (D65)
  const fichas = new FichasDePasta(randomUUID)
  const pastasLivres = (): string[] => contexto.perfis.detectados().flatMap((p) => (p.pastaLivre ? [p.pastaLivre] : []))
  registrarHandlersPerfis(contexto.perfis, fichas)
  registrarHandlersRepos(contexto.repos, fichas, pastasLivres)
  // repositorio compartilhado de cada conta (D68): baixa ao abrir e a cada 15 min
  const compartilhado = montarCompartilhado(contexto.armazem, contexto.perfis)
  registrarHandlersCompartilhado(compartilhado, fichas, contexto.repos)
  compartilhado.iniciar()
  // atualizar sozinho quando o PC esta parado (D69); so no app instalado
  // Fatia 46: as escolhas da tela moram num arquivo do main, nao no armazenamento do navegador
  const preferencias = registrarHandlersPreferencias(join(app.getPath('userData'), 'preferencias.json'))
  const gravarAntesDeSair = async (): Promise<void> => {
    await preferencias.despejar().catch((erro: unknown) => log('warn', 'preferências: não deu para gravar ao sair', erro))
    descarregarArmazenamentoDaTela()
  }
  const pararAtualizador = montarAtualizador(contexto, gravarAntesDeSair)
  registrarHandlersCopias(contexto.repos, rodarGitReal)
  registrarHandlersMensagens(join(app.getPath('userData'), 'mensagens.json'))
  const blocos = registrarHandlersBlocos(
    join(app.getPath('userData'), 'blocos.json'),
    () => contexto.armazem.carregar().notas ?? [],
    () => contexto.armazem.carregar().quadros.map((q) => q.id),
    envioDeBlocos(contexto),
  )
  // T40.4: "Abrir agente" de um bloco cria o quadro aqui e liga o bloco a ele pelo servico de blocos
  const pastasQuadros = { perfis: contexto.perfis, repos: contexto.repos }
  registrarHandlersQuadros(contexto.quadros, contexto.time, pastasQuadros, blocos.ligarBloco)
  // T39.1: quadro fechado ou pasta tirada leva junto as linhas de bloco que iam ate ele
  contexto.tirouQuadro.ligar({ aoTirarQuadro: blocos.limparQuadros })
  // T42.4: as ferramentas da lousa do agente respondem "ainda abrindo" ate o arquivo dos blocos terminar de ler
  const caixaDo = (id: string): Caixa | undefined => contexto.armazem.carregar().quadros.find((q) => q.id === id)?.caixa
  const caixasDosQuadros = (): Caixa[] => contexto.armazem.carregar().quadros.map((q) => q.caixa)
  void blocos.acesso.then((a) => contexto.portaBlocos.ligar({ ...a, quadros: caixasDosQuadros, caixaDo }))
  registrarHandlersVistas(contexto.armazem)
  // CG-D (D91): quadros de site; a origem de prova so vale dentro de um cenario, fora do instalador
  const sites = registrarHandlersSite(
    contexto.armazem,
    siteDeProva(process.argv, app.isPackaged, lerCenario(process.argv, app.isPackaged) !== null),
  )
  registrarHandlersTime(contexto)
  registrarHandlersLousa(contexto)
  // R3.13: agente parado ha 2 h hiberna (na prova `sono-rapido`, em 3 s)
  const sono = sonoRapidoNaRodada(process.argv, app.isPackaged)
  const ritmo = sono.rapido ? { quietoMs: 3000, varreduraMs: 1000, exigirClaude: !sono.semClaude } : RITMO_NORMAL
  const { hibernacao, adormecer, parar: pararHibernacao } = montarHibernacao(contexto, ritmo)
  registrarHandlerDormir(contexto, adormecer)
  // Fatia 47: o kanban ao vivo; o rastreador segue o KANBAN.md de cada agente que abre
  const rastreadorDoKanban = registrarHandlersKanban(contexto, join(app.getPath('userData'), 'kanban-vivo'))
  registrarHandlersTerminais(contexto, (id) => hibernacao.mexeu(id), rastreadorDoKanban.seguir)
  registrarHandlersArquivos(contexto)
  registrarPrevia(contexto.arquivos)
  registrarHandlersAgentes(contexto)
  iniciarPonte(contexto)
  // ferramenta de criar colegas (A19): sem o servidor, os agentes so abrem sem ela
  contexto.mcp.iniciar().catch((erro: unknown) => log('warn', 'o servidor dos agentes não abriu', erro))
  const pararVigiaDeTravadas = vigiarTravadas()
  let despejado = false
  let encerrado = false
  app.on('before-quit', (evento) => {
    // blocos.json e preferencias.json: o que ainda nao foi gravado grava antes de sair, e o armazenamento da tela
    // e descarregado no disco (uma vez so; depois o app fecha de novo). Vale para o fechar normal e para a atualizacao.
    if (!despejado) {
      evento.preventDefault()
      despejado = true
      const blocosGravados = blocos.temPendencia()
        ? blocos.despejar().catch((erro: unknown) => log('warn', 'blocos: não deu para gravar ao sair', erro))
        : Promise.resolve()
      void blocosGravados.then(gravarAntesDeSair).finally(() => app.quit())
      return
    }
    if (encerrado) return
    encerrado = true
    pararHibernacao()
    pararVigiaDeTravadas()
    rastreadorDoKanban.parar()
    sites.fecharTudo()
    compartilhado.parar()
    pararAtualizador()
    contexto.mcp.parar()
    contexto.terminais.fecharTodos()
    contexto.vigia.fecharTodos()
    contexto.agentes.parar()
  })
}

/** Linha de status dos agentes (T17.2): se a pasta falhar, os agentes so ficam sem painel. */
function iniciarPonte(contexto: Contexto): void {
  try {
    contexto.agentes.iniciar(contexto.quadros.listar().map((q) => q.id))
  } catch (erro) {
    log('warn', 'a pasta dos agentes não abriu; os agentes ficam sem painel', erro)
  }
}

async function iniciar(): Promise<void> {
  // Mesmo id do instalador (electron-builder.yml): sem ele o Windows nao mostra a notificacao
  app.setAppUserModelId('ia.lousa.app')
  app.on('browser-window-focus', (_evento, janela) => AvisosDoWindows.pararDePiscar(janela))
  await app.whenReady()
  // A tela nunca precisa de camera, microfone, notificacoes do navegador etc.
  session.defaultSession.setPermissionRequestHandler((_conteudo, _permissao, responder) =>
    responder(false),
  )
  registrarCanais()
  criarJanelaPrincipal({
    mostrar: true,
    lembrarEm: join(app.getPath('userData'), 'janela.json'),
    aparenciaEm: arquivoDaAparencia(),
  })
}

function focarJanelaExistente(): void {
  const [janela] = BrowserWindow.getAllWindows()
  if (!janela) return
  if (janela.isMinimized()) janela.restore()
  janela.focus()
}

declararPrevia() // antes do app ficar pronto (D116)

// O nome no Windows virou Salazar (D45) e depois Mãozinha (D50), mas os dados (estado, contas, logins do gh) continuam em
// %APPDATA%/lousa-ia, fixado para nao depender do nome do pacote (nunca no smoke nem nas provas)
if (usaPastaReal(process.argv)) app.setPath('userData', join(app.getPath('appData'), 'lousa-ia'))

// D98: o fork do node-pty ao fechar um terminal chega aqui como um Mãozinha novo; so responde e sai
if (atenderAjudantePty(process.argv, (codigo) => app.exit(codigo))) {
  // nada mais: nem trava de instancia unica, nem registros, nem janela
} else if (process.argv.includes('--smoke')) {
  // antes de registrarCanais: o contexto le o estado de dentro da pasta de dados
  const pasta = pastaDoSmoke(process.argv, tmpdir())
  if (pasta) app.setPath('userData', pasta)
  registrarCanais()
  iniciarSmoke()
} else if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  ligarRegistros()
  app.on('second-instance', focarJanelaExistente)
  app.on('window-all-closed', () => app.quit())
  iniciar().catch((erro: unknown) => {
    log('error', 'falha ao iniciar', erro)
    app.exit(1)
  })
}
