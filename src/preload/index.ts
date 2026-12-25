// Ponte entre a tela (sandbox, sem Node) e o main. So repassa chamadas do
// contrato em src/shared/ipc.ts; nenhuma regra mora aqui.
import { contextBridge, ipcRenderer, webUtils, type IpcRendererEvent } from 'electron'
import type { Op } from '../shared/blocos/ops'
import { IPC, type LousaApi } from '../shared/ipc'
import { IPC_BLOCOS_COPIAR_IMAGEM, IPC_BLOCOS_ENVIAR } from '../shared/ipcBlocos'
import { IPC_CODEX } from '../shared/ipcCodex'
import { IPC_KANBAN } from '../shared/ipcKanban'
import { IPC_PREPARO, type FasePreparo } from '../shared/preparo'
import { apiSite } from './site'
import type {
  AvisoAgente,
  AvisoPedidoColegas,
  ColegaNovo,
  EstadoCompartilhado,
  EventoRepasse,
  OndeEscreve,
  PainelAgente,
  Quadro,
  Repo,
  UsoConta,
} from '../shared/model'

/** Assina um evento do main entregando so o payload (nunca o `event`); devolve o cancelar. */
function inscrever<T>(canal: string, cb: (payload: T) => void): () => void {
  const ouvinte = (_evento: IpcRendererEvent, payload: T): void => cb(payload)
  ipcRenderer.on(canal, ouvinte)
  return () => {
    ipcRenderer.removeListener(canal, ouvinte)
  }
}

const api: LousaApi = {
  appInfo: () => ipcRenderer.invoke(IPC.appInfo),
  app: {
    copiar: (texto) => ipcRenderer.invoke(IPC.appCopiar, { texto }),
    colar: () => ipcRenderer.invoke(IPC.appColar),
    temImagem: () => ipcRenderer.invoke(IPC.appTemImagem),
    caminhoDoArquivo: (arquivo) => webUtils.getPathForFile(arquivo),
    erroDaTela: (mensagem) => ipcRenderer.invoke(IPC.appErroDaTela, { mensagem }),
    abrirRegistros: () => ipcRenderer.invoke(IPC.appAbrirRegistros),
    aparenciaJanela: (tema) => ipcRenderer.invoke(IPC.appAparenciaJanela, { tema }),
    atualizacao: () => ipcRenderer.invoke(IPC.appAtualizacao),
    instalarAtualizacao: () => ipcRenderer.invoke(IPC.appInstalarAtualizacao),
    aoAtualizacao: (cb) => inscrever<{ versao: string } | null>(IPC.appAtualizacaoMudou, cb),
  },
  perfis: {
    listar: () => ipcRenderer.invoke(IPC.perfisListar),
    renomear: (perfilId, nome) => ipcRenderer.invoke(IPC.perfisRenomear, { perfilId, nome }),
    atualizarConta: (perfilId) => ipcRenderer.invoke(IPC.perfisAtualizarConta, { perfilId }),
    criar: (provedor, nome, plano) => ipcRenderer.invoke(IPC.perfisCriar, { provedor, nome, plano }),
    definirPlano: (perfilId, plano) => ipcRenderer.invoke(IPC.perfisDefinirPlano, { perfilId, plano }),
    definirGit: (perfilId, git) => ipcRenderer.invoke(IPC.perfisDefinirGit, { perfilId, git }),
    definirPastaLivre: (perfilId, ficha) => ipcRenderer.invoke(IPC.perfisDefinirPastaLivre, { perfilId, ficha }),
    uso: () => ipcRenderer.invoke(IPC.perfisUso),
    aoUso: (cb) => inscrever<UsoConta>(IPC.perfisUsoMudou, cb),
  },
  repos: {
    escolherPasta: () => ipcRenderer.invoke(IPC.reposEscolherPasta),
    adicionar: (ficha, perfilId) => ipcRenderer.invoke(IPC.reposAdicionar, { ficha, perfilId }),
    remover: (repoId) => ipcRenderer.invoke(IPC.reposRemover, { repoId }),
    temKanban: (repoId) => ipcRenderer.invoke(IPC.reposTemKanban, { repoId }),
    pastaAmpla: (repoId) => ipcRenderer.invoke(IPC.reposPastaAmpla, { repoId }),
  },
  quadros: {
    criar: (repoId, tipo, perfilId, opcoes) =>
      ipcRenderer.invoke(IPC.quadrosCriar, { repoId, tipo, perfilId, ...opcoes }),
    criarLivre: (tipo, perfilId, opcoes) => ipcRenderer.invoke(IPC.quadrosCriarLivre, { tipo, perfilId, ...opcoes }),
    aoProjeto: (cb) => inscrever<{ quadro: Quadro; repo: Repo }>(IPC.quadrosProjeto, cb),
    remover: (quadroId) => ipcRenderer.invoke(IPC.quadrosRemover, { quadroId }),
    trocarConta: (quadroId, perfilId) => ipcRenderer.invoke(IPC.quadrosTrocarConta, { quadroId, perfilId }),
    definirPapel: (quadroId, papel) => ipcRenderer.invoke(IPC.quadrosDefinirPapel, { quadroId, papel }),
    aoFocar: (cb) => inscrever<{ quadroId: string }>(IPC.quadrosFocar, (p) => cb(p.quadroId)),
  },
  copias: {
    resumo: (repoId) => ipcRenderer.invoke(IPC.copiasResumo, { repoId }),
    juntar: (repoId) => ipcRenderer.invoke(IPC.copiasJuntar, { repoId }),
    diff: (repoId, caminho) => ipcRenderer.invoke(IPC.copiasDiff, { repoId, caminho }),
    aceita: (repoId) => ipcRenderer.invoke(IPC.copiasAceita, { repoId }),
    branchesJuntadas: () => ipcRenderer.invoke(IPC.copiasBranchesJuntadas),
    apagarBranches: (repoId) => ipcRenderer.invoke(IPC.copiasApagarBranches, { repoId }),
  },
  mensagens: {
    listar: () => ipcRenderer.invoke(IPC.mensagensListar),
    salvar: (mensagens) => ipcRenderer.invoke(IPC.mensagensSalvar, { mensagens }),
  },
  blocos: {
    listar: () => ipcRenderer.invoke(IPC.blocosListar, {}),
    aplicar: (ops) => ipcRenderer.invoke(IPC.blocosAplicar, { ops }),
    aoMudar: (cb) => inscrever<{ ops: Op[] }>(IPC.blocosMudou, (p) => cb(p.ops)),
    enviar: (blocoIds, quadroIds, pedido) => ipcRenderer.invoke(IPC_BLOCOS_ENVIAR, { blocoIds, quadroIds, pedido }),
    copiarImagem: (png) => ipcRenderer.invoke(IPC_BLOCOS_COPIAR_IMAGEM, { png }),
  },
  preferencias: {
    ler: () => ipcRenderer.invoke(IPC.preferenciasLer),
    migrar: (valores) => ipcRenderer.invoke(IPC.preferenciasMigrar, { valores }),
    gravar: (chave, valor) => ipcRenderer.invoke(IPC.preferenciasGravar, { chave, valor }),
    salvar: () => ipcRenderer.invoke(IPC.preferenciasSalvar),
  },
  preparo: {
    mostrar: (terminalId) => ipcRenderer.invoke(IPC_PREPARO.mostrar, { terminalId }),
    aoMudar: (cb) => inscrever<{ terminalId: string; fase: FasePreparo }>(IPC_PREPARO.mudou, (p) => cb(p.terminalId, p.fase)),
  },
  codex: {
    modelos: (quadroId) => ipcRenderer.invoke(IPC_CODEX.modelos, { quadroId }),
  },
  kanban: {
    ler: (quadroId) => ipcRenderer.invoke(IPC_KANBAN.ler, { quadroId }),
    aoMudar: (cb) => inscrever<{ chave: string }>(IPC_KANBAN.mudou, (p) => cb(p.chave)),
  },
  vistas: {
    salvar: (nome, layout) => ipcRenderer.invoke(IPC.vistasSalvar, { nome, layout }),
    remover: (vistaId) => ipcRenderer.invoke(IPC.vistasRemover, { vistaId }),
  },
  time: {
    ligar: (de, para) => ipcRenderer.invoke(IPC.timeLigar, { de, para }),
    ajustar: (ligacaoId, mudanca) => ipcRenderer.invoke(IPC.timeAjustar, { ligacaoId, mudanca }),
    desligar: (ligacaoId) => ipcRenderer.invoke(IPC.timeDesligar, { ligacaoId }),
    colega: (quadroId, posicao) => ipcRenderer.invoke(IPC.timeColega, { quadroId, posicao }),
    separar: (ligacaoId) => ipcRenderer.invoke(IPC.timeSeparar, { ligacaoId }),
    aoPedidoColegas: (cb) => inscrever<AvisoPedidoColegas>(IPC.timePedidoColegas, cb),
    responderPedido: (pedidoId, aceitar) => ipcRenderer.invoke(IPC.timeResponderPedido, { pedidoId, aceitar }),
    aoColegaCriado: (cb) => inscrever<ColegaNovo>(IPC.timeColegaCriado, cb),
    juntar: (ligacaoId) => ipcRenderer.invoke(IPC.timeJuntar, { ligacaoId }),
    passar: (ligacaoId) => ipcRenderer.invoke(IPC.timePassar, { ligacaoId }),
    aoRepasse: (cb) => inscrever<EventoRepasse>(IPC.timeRepasse, cb),
  },
  lousa: {
    carregar: () => ipcRenderer.invoke(IPC.lousaCarregar),
    salvarLayout: (layout) => ipcRenderer.invoke(IPC.lousaSalvarLayout, layout),
  },
  terminais: {
    abrir: (alvo, cols, rows) => ipcRenderer.invoke(IPC.terminaisAbrir, { alvo, cols, rows }),
    escrever: (terminalId, dados) => ipcRenderer.invoke(IPC.terminaisEscrever, { terminalId, dados }),
    fecharLogin: (perfilId) => ipcRenderer.invoke(IPC.terminaisFecharLogin, { perfilId }),
    redimensionar: (terminalId, cols, rows) =>
      ipcRenderer.invoke(IPC.terminaisRedimensionar, { terminalId, cols, rows }),
    aoDados: (cb) => inscrever<{ terminalId: string; dados: string }>(IPC.terminaisDados, (p) => cb(p.terminalId, p.dados)),
    aoSair: (cb) => inscrever<{ terminalId: string; codigo: number }>(IPC.terminaisSaiu, (p) => cb(p.terminalId, p.codigo)),
    aoEstado: (cb) =>
      inscrever<{ terminalId: string; aviso: AvisoAgente }>(IPC.terminaisEstado, (p) => cb(p.terminalId, p.aviso)),
  },
  arquivos: {
    listar: (repoId, relativo) => ipcRenderer.invoke(IPC.arquivosListar, { repoId, relativo }),
    abrir: (repoId, relativo) => ipcRenderer.invoke(IPC.arquivosAbrir, { repoId, relativo }),
    ler: (repoId, relativo) => ipcRenderer.invoke(IPC.arquivosLer, { repoId, relativo }),
    abrirFora: (repoId, relativo) => ipcRenderer.invoke(IPC.arquivosAbrirFora, { repoId, relativo }),
    mostrarNaPasta: (repoId, relativo) => ipcRenderer.invoke(IPC.arquivosMostrarNaPasta, { repoId, relativo }),
    abrirLink: (url) => ipcRenderer.invoke(IPC.arquivosAbrirLink, { url }),
    vigiar: (pastas) => ipcRenderer.invoke(IPC.arquivosVigiar, { pastas }),
    buscar: (texto) => ipcRenderer.invoke(IPC.arquivosBuscar, { texto }),
    resolver: (repoIds, textos, pastas) => ipcRenderer.invoke(IPC.arquivosResolver, { repoIds, textos, pastas }),
    aoMudar: (cb) => inscrever<{ repoId: string; caminhos: string[] }>(IPC.arquivosMudou, (p) => cb(p.repoId, p.caminhos)),
  },
  agentes: {
    ultimoPainel: (quadroId) => ipcRenderer.invoke(IPC.agentesUltimoPainel, { quadroId }),
    aoPainel: (cb) =>
      inscrever<{ quadroId: string; painel: PainelAgente }>(IPC.agentesPainel, (p) => cb(p.quadroId, p.painel)),
    compactar: (quadroId) => ipcRenderer.invoke(IPC.agentesCompactar, { quadroId }),
    prefCompactar: (pref) => ipcRenderer.invoke(IPC.agentesPrefCompactar, pref),
    ajustar: (quadroId, mudanca) => ipcRenderer.invoke(IPC.agentesAjustar, { quadroId, mudanca }),
    aoEscrevendo: (cb) => inscrever<OndeEscreve>(IPC.agentesEscrevendo, cb),
    aoReabrir: (cb) => inscrever<{ quadroId: string }>(IPC.agentesReabrir, (p) => cb(p.quadroId)),
    dormir: (quadroId) => ipcRenderer.invoke(IPC.agentesDormir, { quadroId }),
    aoDormir: (cb) => inscrever<{ quadroId: string }>(IPC.agentesDormiu, (p) => cb(p.quadroId)),
  },
  compartilhado: {
    listar: () => ipcRenderer.invoke(IPC.compartilhadoListar),
    conectar: (perfilId, url, ficha) => ipcRenderer.invoke(IPC.compartilhadoConectar, { perfilId, url, ficha }),
    desconectar: (perfilId) => ipcRenderer.invoke(IPC.compartilhadoDesconectar, { perfilId }),
    ler: (perfilId) => ipcRenderer.invoke(IPC.compartilhadoLer, { perfilId }),
    atualizar: (perfilId) => ipcRenderer.invoke(IPC.compartilhadoAtualizar, { perfilId }),
    enviar: (perfilId, frase) => ipcRenderer.invoke(IPC.compartilhadoEnviar, { perfilId, frase }),
    aoMudar: (cb) => inscrever<EstadoCompartilhado>(IPC.compartilhadoMudou, cb),
  },
  site: apiSite,
}

contextBridge.exposeInMainWorld('lousa', api)
