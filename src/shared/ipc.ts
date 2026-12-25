// Contrato entre o main e a tela. Todo canal novo nasce aqui (ou num ipc<Parte>.ts): nome, entrada e saida. O preload
// so repassa e o main valida a entrada com zod (src/main/ipc.ts). Nao importa nada de runtime, so tipos.

import type {
  Abertura,
  AjusteAgente,
  AlvoTerminal,
  AvisoAgente,
  AvisoPedidoColegas,
  BranchesDaPasta,
  Caixa,
  DiffArquivo,
  ConteudoArquivo,
  EstadoTela,
  EventoRepasse,
  FimDaCopia,
  GitDaConta,
  ItemArquivo,
  ColegaNovo,
  Ligacao,
  ModoLigacao,
  PainelAgente,
  OndeEscreve,
  PerfilComConta,
  PlanoConta,
  PrefCompactar,
  Posicao,
  Provedor,
  Quadro,
  QuandoAjusta,
  Repo,
  ResultadoJuntarTime,
  ResumoCopia,
  StatusConta,
  TipoQuadro,
  UsoConta,
  Viewport,
  VistaSalva,
} from './model'
import type { ApiBlocos } from './ipcBlocos'
import type { ApiCodex } from './ipcCodex'
import type { ApiCompartilhado } from './ipcCompartilhado'
import type { ApiKanban } from './ipcKanban'
import type { ApiPreparo, TerminalAberto } from './preparo'
import type { ApiPreferencias } from './ipcPreferencias'
import type { SiteApi } from './ipcSite'
import type { TemaDaJanela } from './tema'

export const IPC = {
  appInfo: 'app:info',
  appCopiar: 'app:copiar',
  appColar: 'app:colar',
  appTemImagem: 'app:temImagem',
  appErroDaTela: 'app:erroDaTela',
  appAtualizacao: 'app:atualizacao', // a versao nova pronta na pasta deste PC (D69); null = nenhuma
  appInstalarAtualizacao: 'app:instalarAtualizacao',
  appAtualizacaoMudou: 'app:atualizacaoMudou', // evento main -> tela
  appAbrirRegistros: 'app:abrirRegistros',
  appAparenciaJanela: 'app:aparenciaJanela', // tela -> main: o tema da tela (F1b); a janela muda de cor e lembra
  perfisListar: 'perfis:listar',
  perfisRenomear: 'perfis:renomear',
  perfisAtualizarConta: 'perfis:atualizarConta',
  perfisCriar: 'perfis:criar',
  perfisDefinirGit: 'perfis:definirGit',
  perfisDefinirPlano: 'perfis:definirPlano', // selo GRATIS/PAGO informado pelo usuario (D90)
  perfisDefinirPastaLivre: 'perfis:definirPastaLivre', // onde nasce o quadro livre da conta (D65)
  perfisUso: 'perfis:uso',
  perfisUsoMudou: 'perfis:usoMudou', // evento main -> tela (uso da conta, T20.1)
  reposEscolherPasta: 'repos:escolherPasta',
  reposAdicionar: 'repos:adicionar',
  reposRemover: 'repos:remover',
  reposTemKanban: 'repos:temKanban',
  reposPastaAmpla: 'repos:pastaAmpla', // a pasta e a do usuario ou acima dela? (R2.10)
  quadrosCriar: 'quadros:criar',
  quadrosCriarLivre: 'quadros:criarLivre', // quadro na pasta livre da conta, sem escolher pasta (D65)
  quadrosProjeto: 'quadros:projeto', // evento main -> tela: o projeto em que o agente mexe mudou (D65)
  quadrosRemover: 'quadros:remover',
  quadrosTrocarConta: 'quadros:trocarConta',
  quadrosDefinirPapel: 'quadros:definirPapel',
  quadrosFocar: 'quadros:focar', // evento main -> tela (clique na notificacao)
  copiasResumo: 'copias:resumo',
  copiasJuntar: 'copias:juntar',
  copiasDiff: 'copias:diff',
  copiasAceita: 'copias:aceita', // a pasta aceita copia separada? (R1.5)
  copiasBranchesJuntadas: 'copias:branchesJuntadas', // branches de copias que ja se foram (R3.16)
  copiasApagarBranches: 'copias:apagarBranches',
  mensagensListar: 'mensagens:listar',
  mensagensSalvar: 'mensagens:salvar',
  blocosListar: 'blocos:listar',
  blocosAplicar: 'blocos:aplicar',
  blocosMudou: 'blocos:mudou', // evento main -> tela
  vistasSalvar: 'vistas:salvar',
  vistasRemover: 'vistas:remover',
  timeLigar: 'time:ligar',
  timeAjustar: 'time:ajustar',
  timeDesligar: 'time:desligar',
  timeColega: 'time:colega',
  timeSeparar: 'time:separar',
  timePedidoColegas: 'time:pedidoColegas', // evento main -> tela: o agente pediu colegas (A19)
  timeResponderPedido: 'time:responderPedido',
  timeColegaCriado: 'time:colegaCriado', // evento main -> tela: colega que o agente pediu nasceu (A19)
  timeJuntar: 'time:juntar', // juntar as copias do time na original, em ordem (T31.1)
  timePassar: 'time:passar', // botao da linha: passar agora ou continuar depois do freio (T30.1)
  timeRepasse: 'time:repasse', // evento main -> tela: o que aconteceu na linha (T30.1)
  lousaCarregar: 'lousa:carregar',
  lousaSalvarLayout: 'lousa:salvarLayout',
  terminaisAbrir: 'terminais:abrir',
  terminaisEscrever: 'terminais:escrever',
  terminaisRedimensionar: 'terminais:redimensionar',
  terminaisFecharLogin: 'terminais:fecharLogin',
  terminaisDados: 'terminais:dados', // evento main -> tela
  terminaisSaiu: 'terminais:saiu', // evento main -> tela
  terminaisEstado: 'terminais:estado', // evento main -> tela (OSC 7501, T8.1)
  arquivosListar: 'arquivos:listar',
  arquivosAbrir: 'arquivos:abrir',
  arquivosLer: 'arquivos:ler',
  arquivosAbrirFora: 'arquivos:abrirFora',
  arquivosMostrarNaPasta: 'arquivos:mostrarNaPasta',
  arquivosAbrirLink: 'arquivos:abrirLink',
  arquivosVigiar: 'arquivos:vigiar',
  arquivosBuscar: 'arquivos:buscar',
  arquivosResolver: 'arquivos:resolver', // caminho citado no terminal -> arquivo que existe (R1.6)
  arquivosMudou: 'arquivos:mudou', // evento main -> tela
  agentesUltimoPainel: 'agentes:ultimoPainel',
  agentesPainel: 'agentes:painel', // evento main -> tela (linha de status do agente, T17.2)
  agentesCompactar: 'agentes:compactar',
  agentesPrefCompactar: 'agentes:prefCompactar', // a tela conta a escolha de compactar sozinho (A17)
  agentesAjustar: 'agentes:ajustar',
  agentesEscrevendo: 'agentes:escrevendo', // evento main -> tela: a pasta do projeto onde o agente salvou (A16)
  agentesReabrir: 'agentes:reabrir', // evento main -> tela: o main fechou o agente; abra de novo (D49)
  agentesDormir: 'agentes:dormir', // o usuario poe o quadro para dormir agora (D112)
  agentesDormiu: 'agentes:dormiu', // evento main -> tela: o agente hibernou; mostre a capa (R3.13)
  // repositorio compartilhado da conta (D68)
  compartilhadoListar: 'compartilhado:listar',
  compartilhadoConectar: 'compartilhado:conectar',
  compartilhadoDesconectar: 'compartilhado:desconectar',
  compartilhadoLer: 'compartilhado:ler',
  compartilhadoAtualizar: 'compartilhado:atualizar',
  compartilhadoEnviar: 'compartilhado:enviar',
  compartilhadoMudou: 'compartilhado:mudou', // evento main -> tela
  preferenciasLer: 'preferencias:ler', // as escolhas da tela moram em preferencias.json no main (Fatia 46)
  preferenciasMigrar: 'preferencias:migrar',
  preferenciasGravar: 'preferencias:gravar',
  preferenciasSalvar: 'preferencias:salvar',
} as const

/** Posicao e tamanho que a tela quer guardar. O main valida e ignora ids que nao existem. */
export interface LayoutLousa {
  quadros: Array<{ id: string; caixa: Caixa }>
  viewport: Viewport
}

export interface AppInfo {
  version: string
  electron: string
  platform: string
}

/** O que a tela enxerga em `window.lousa`. */
export interface LousaApi {
  appInfo(): Promise<AppInfo>
  /** Area de transferencia do Windows (T8.3): a tela nao tem permissao direta. */
  app: {
    copiar(texto: string): Promise<void>
    colar(): Promise<string>
    /** Ha uma imagem (um print) na area de transferencia? So sim ou nao: a imagem nunca vem (T16.1). */
    temImagem(): Promise<boolean>
    /** Caminho no disco de um arquivo solto na tela (T16.2); '' se nao vier do disco. Sem IPC. */
    caminhoDoArquivo(arquivo: File): string
    /** Erro nao tratado na tela vai para o arquivo de registros (T8.6). */
    erroDaTela(mensagem: string): Promise<void>
    /** Abre a pasta dos registros no Explorador do Windows. */
    abrirRegistros(): Promise<void>
    /** O tema da tela mudou (F1b): o main pinta o fundo da janela e guarda para a proxima abertura. So o nome. */
    aparenciaJanela(tema: TemaDaJanela): Promise<void>
    /** Versao nova pronta para instalar sozinha quando o PC ficar parado (D69); null = nenhuma. */
    atualizacao(): Promise<{ versao: string } | null>
    /** "Instalar agora": fecha o app e instala; lanca se nao ha versao nova. */
    instalarAtualizacao(): Promise<void>
    aoAtualizacao(cb: (pronta: { versao: string } | null) => void): () => void
  }
  perfis: {
    listar(): Promise<PerfilComConta[]>
    renomear(perfilId: string, nome: string): Promise<PerfilComConta>
    atualizarConta(perfilId: string): Promise<StatusConta>
    /** Cria a pasta vazia da conta nova (T1.8); o login vem depois, pelo cartao. */
    criar(provedor: Provedor, nome: string, plano?: PlanoConta): Promise<PerfilComConta>
    /** Nome, e-mail e GitHub proprio da conta (C1, D42); null = usa o git do PC. */
    definirGit(perfilId: string, git: GitDaConta | null): Promise<PerfilComConta>
    /** Plano da conta informado pelo usuario (D90); null apaga (volta a "nao informado"). */
    definirPlano(perfilId: string, plano: PlanoConta | null): Promise<PerfilComConta>
    /** Pasta do quadro livre da conta (D65): a `ficha` do seletor de pasta; null tira. */
    definirPastaLivre(perfilId: string, ficha: string | null): Promise<PerfilComConta>
    /** Uso de cada conta Claude que ja teve um agente falando (T20.1); so em memoria. */
    uso(): Promise<UsoConta[]>
    aoUso(cb: (uso: UsoConta) => void): () => void
  }
  repos: {
    /**
     * Abre o seletor de pasta do Windows; null se o usuario cancelar. O caminho e so para mostrar:
     * quem adiciona e a `ficha`, de uso unico (R2.11).
     */
    escolherPasta(): Promise<{ ficha: string; caminho: string; sugestaoPerfilId: string | null } | null>
    adicionar(ficha: string, perfilId: string): Promise<Repo>
    /** Numa copia separada (D18), diz se a copia foi apagada ou mantida. */
    remover(repoId: string): Promise<FimDaCopia>
    /** O projeto desta pasta ja tem KANBAN.md (na pasta ou acima, ate a raiz do git; A22)? */
    temKanban(repoId: string): Promise<boolean>
    /** A pasta e a do usuario (ou acima dela)? Um agente ali enxerga as pastas das contas (R2.10). */
    pastaAmpla(repoId: string): Promise<boolean>
  }
  quadros: {
    /**
     * `posicao` ausente = ao lado dos outros quadros. `separado` = numa copia separada da pasta
     * (git worktree com branch propria, D18): `repo` traz a copia nova; sem copia, null.
     */
    criar(
      repoId: string,
      tipo: TipoQuadro,
      perfilId: string,
      opcoes?: { posicao?: Posicao; separado?: boolean; kanban?: boolean; blocoOrigem?: string }, // T40.4: id do bloco
    ): Promise<{ quadro: Quadro; repo: Repo | null; aviso?: string }>
    /**
     * Quadro livre (D65): nasce na pasta livre da conta, sem escolher pasta; `repo` e essa pasta
     * (nova na lista ou a que ja estava). Conta sem pasta livre lanca.
     */
    criarLivre(tipo: TipoQuadro, perfilId: string, opcoes?: { posicao?: Posicao; kanban?: boolean; blocoOrigem?: string }): Promise<{ quadro: Quadro; repo: Repo; aviso?: string }>
    /** O agente comecou a mexer noutro projeto (D65): o quadro com o `projeto` novo e a pasta dele. */
    aoProjeto(cb: (mudou: { quadro: Quadro; repo: Repo }) => void): () => void
    /** Fechar o ultimo quadro de uma copia tenta limpa-la sem perder trabalho. */
    remover(quadroId: string): Promise<FimDaCopia>
    /** Mesmo quadro e pasta, outra conta: reinicia o terminal e a conversa vai junto (D14). */
    trocarConta(quadroId: string, perfilId: string): Promise<Quadro>
    /** Nome no time ("Revisor"), ate 40 letras; vazio tira (T29.1). */
    definirPapel(quadroId: string, papel: string): Promise<Quadro>
    /** Clique na notificacao do Windows: a lousa enquadra este quadro. */
    aoFocar(cb: (quadroId: string) => void): () => void
  }
  /** Copia separada (D18, D19): o que ela tem e juntar na pasta original. */
  copias: {
    resumo(repoId: string): Promise<ResumoCopia>
    /** Merge da branch da copia na branch atual da original; conflito nao muda nada e lanca. */
    juntar(repoId: string): Promise<{ branchAlvo: string }>
    /** O que a copia mudou num arquivo da lista do resumo (T22.1); outro caminho e recusado. */
    diff(repoId: string, caminho: string): Promise<DiffArquivo>
    /** A pasta (ou a original dela) e a raiz de um repositorio git? Sem isso, nada de copia separada (R1.5). */
    aceita(repoId: string): Promise<boolean>
    /** Pastas originais com branches `lousa/*` ja juntadas e sem copia viva (R3.16). */
    branchesJuntadas(): Promise<BranchesDaPasta[]>
    /** Apaga (git branch -d) as dessa pasta, recalculadas no main; devolve quantas sairam. */
    apagarBranches(repoId: string): Promise<number>
  }
  /** Mensagens prontas (T25, D33): frases guardadas para mandar a um ou varios quadros. */
  mensagens: {
    listar(): Promise<string[]>
    /** Grava a lista inteira; volta limpa (sem vazias nem repetidas, ate 30). */
    salvar(mensagens: string[]): Promise<string[]>
  }
  /** Vistas salvas (T27, D35): arrumacoes da lousa com nome. Voltar a uma e coisa da tela. */
  vistas: {
    /** Guarda (o mesmo nome substitui) e devolve a lista nova. */
    salvar(nome: string, layout: LayoutLousa): Promise<VistaSalva[]>
    remover(vistaId: string): Promise<VistaSalva[]>
  }
  /** Time de agentes (T28, D39): linhas "este entrega para aquele". A tela so manda ids. */
  time: {
    /** Lanca com o motivo quando as regras recusam (shared/time.ts). Nasce no automatico. */
    ligar(de: string, para: string): Promise<Ligacao>
    ajustar(ligacaoId: string, mudanca: { modo?: ModoLigacao; pausada?: boolean }): Promise<Ligacao>
    desligar(ligacaoId: string): Promise<void>
    /** Agente novo ligado a este: mesma conta e repositorio, numa copia propria (T28.3). */
    colega(quadroId: string, posicao?: Posicao): Promise<ColegaNovo>
    /** Linha ambar: colega numa copia no lugar do `para`; o quadro antigo fica aberto. */
    separar(ligacaoId: string): Promise<ColegaNovo>
    /** O agente pediu colegas pela ferramenta do Mãozinha (A19): mostrar e tirar a pergunta. */
    aoPedidoColegas(cb: (aviso: AvisoPedidoColegas) => void): () => void
    /** O clique na pergunta: so com `aceitar` o main cria os colegas. */
    responderPedido(pedidoId: string, aceitar: boolean): Promise<void>
    /** Colega que o agente pediu e o usuario aceitou: entra na lousa. */
    aoColegaCriado(cb: (colega: ColegaNovo) => void): () => void
    /** Junta as copias do time da linha na pasta original, na ordem de entrega (T31.1). */
    juntar(ligacaoId: string): Promise<ResultadoJuntarTime>
    /** Passa o trabalho do `de` agora (perguntar, ou Continuar depois do freio); retoma a linha. */
    passar(ligacaoId: string): Promise<void>
    /** Cada repasse, pergunta, freio ou descarte numa linha (T30.1). */
    aoRepasse(cb: (evento: EventoRepasse) => void): () => void
  }
  lousa: {
    carregar(): Promise<EstadoTela>
    salvarLayout(layout: LayoutLousa): Promise<void>
  }
  terminais: {
    /** `aviso` = ultimo estado do agente do quadro (null se nao mandou nenhum). */
    abrir(alvo: AlvoTerminal, cols: number, rows: number): Promise<TerminalAberto>
    escrever(terminalId: string, dados: string): Promise<void>
    redimensionar(terminalId: string, cols: number, rows: number): Promise<void>
    /** Encerra o terminal de login da conta, para o proximo "Entrar" comecar do zero. */
    fecharLogin(perfilId: string): Promise<void>
    /** Devolvem a funcao que cancela a inscricao. */
    aoDados(cb: (terminalId: string, dados: string) => void): () => void
    aoSair(cb: (terminalId: string, codigo: number) => void): () => void
    /** O agente do quadro mudou de estado (trabalhando, esperando voce, terminou...). */
    aoEstado(cb: (terminalId: string, aviso: AvisoAgente) => void): () => void
  }
  /** Pastas na lateral (T7.1): sempre repoId + caminho relativo com '/'; o main confere que fica dentro. */
  arquivos: {
    listar(repoId: string, relativo: string): Promise<ItemArquivo[]>
    /** Clique: documento abre no programa do Windows; texto volta para o leitor. */
    abrir(repoId: string, relativo: string): Promise<Abertura>
    ler(repoId: string, relativo: string): Promise<ConteudoArquivo>
    abrirFora(repoId: string, relativo: string): Promise<void>
    mostrarNaPasta(repoId: string, relativo: string): Promise<void>
    /** So http(s), no navegador. */
    abrirLink(url: string): Promise<void>
    /** Vigia so estas pastas, sem subpastas (D17), e para as outras. */
    vigiar(pastas: Array<{ repoId: string; relativo: string }>): Promise<void>
    /** Ctrl+K (T12.1): arquivos das pastas da lista cujo nome combina (ate 30). */
    buscar(texto: string): Promise<Array<{ repoId: string; relativo: string }>>
    /** Textos citados no terminal: o arquivo que existe numa pasta salva, na mesma ordem; null = nao e link (citados.ts). */
    resolver(repoIds: string[], textos: string[], pastas: string[]): Promise<Array<{ repoId: string; relativo: string } | null>>
    aoMudar(cb: (repoId: string, caminhos: string[]) => void): () => void
  }
  /** O que cada agente Claude conta pela linha de status: modelo, esforco, contexto, uso (T17.2, D24). */
  agentes: {
    /** O ultimo painel que o main guardou do quadro (tela remontada); null antes do primeiro. */
    ultimoPainel(quadroId: string): Promise<PainelAgente | null>
    aoPainel(cb: (quadroId: string, painel: PainelAgente) => void): () => void
    /** O main escreve /compact no agente (T18.1); lanca se ele nao estiver parado. */
    compactar(quadroId: string): Promise<void>
    /** Compactar sozinho ao fim da tarefa acima do limite (A17); a escolha mora na tela. */
    prefCompactar(pref: PrefCompactar): Promise<void>
    /** Guarda modelo/esforco no quadro (T19.1) e diz quando passa a valer no agente aberto. */
    ajustar(quadroId: string, mudanca: AjusteAgente): Promise<QuandoAjusta>
    /** O agente salvou um arquivo: a pasta do projeto dele (A16), para a bolinha da lateral. */
    aoEscrevendo(cb: (onde: OndeEscreve) => void): () => void
    /** O main fechou o agente para ele voltar com o modelo novo na mesma conversa (D49). */
    aoReabrir(cb: (quadroId: string) => void): () => void
    dormir(quadroId: string): Promise<void> // fecha o terminal agora, agente ou comum (D112)
    /** O quadro dormiu (R3.13, D112): a tela troca o terminal pela capa "Dormindo". */
    aoDormir(cb: (quadroId: string) => void): () => void
  }
  compartilhado: ApiCompartilhado // repositorio compartilhado de cada conta (D68)
  blocos: ApiBlocos // espaco de planejamento (F1, fatia 37)
  preferencias: ApiPreferencias // escolhas da tela guardadas no disco pelo main (Fatia 46)
  kanban: ApiKanban // kanban ao vivo da etiqueta do quadro (Fatia 47)
  site: SiteApi // quadros de site (CG-D, D91): o main cria a view; a tela so manda o `qual`, o id e um retangulo
  preparo: ApiPreparo // o agente abrindo (Fatia 51)
  codex: ApiCodex // os modelos da conta do quadro Codex (T48.7)
}
