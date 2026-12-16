// Tipos do domínio, usados por main, preload e tela. Só tipos, nenhum import.
// Fonte: docs/ARQUITETURA.md ("Tipos do domínio"). Mudou aqui, mude lá.

// A lista dos provedores mora aqui, num lugar so (D92): zod, telas e tabelas partem dela. Provedor novo = uma linha
// aqui; o compilador aponta cada tabela que precisa da entrada nova.
export const PROVEDORES = ['claude', 'codex'] as const
export type Provedor = (typeof PROVEDORES)[number] // Claude Code (Anthropic) ou Codex CLI (login ChatGPT)

export const NOME_DO_PROVEDOR: Record<Provedor, string> = { claude: 'Claude', codex: 'Codex' }

/** Extras so do Claude: compactar, hibernar, colegas, celular. O Codex ja tem estado, anel, kanban, modelo e esforço (Fatia 48). */
export const ehClaude = (provedor: Provedor | null | undefined): boolean => provedor === 'claude'

export type PerfilId = string
// claude:   'principal' para ~/.claude; o sufixo em minúsculas de ~/.claude-<sufixo>
// codex:    'cx:padrao' para ~/.codex; 'cx:<sufixo>' para ~/.codex-<sufixo>

// Plano da conta (D90): informado pelo usuário; no Claude o app também lê o `subscriptionType`.
export type PlanoConta = 'gratis' | 'pago'

export interface Perfil {
  id: PerfilId
  provedor: Provedor
  nome: string        // 'Principal' / sufixo com inicial maiúscula / 'Codex' / 'Codex <Sufixo>'
  cor: string         // '#rrggbb'
  configDir: string   // pasta da conta: CLAUDE_CONFIG_DIR (claude) ou CODEX_HOME (codex)
  ehPadrao: boolean   // true só para ~/.claude e ~/.codex: rodam SEM a variável
  raizes: string[]    // pastas cujo conteúdo pertence a esta conta (sugestão)
  git?: GitDaConta    // ausente = o terminal usa o git e o GitHub do PC (C1, D42)
  pastaLivre?: string // onde nasce o quadro livre desta conta (D65); ausente = a conta nao tem quadro livre
  compartilhado?: RepoCompartilhado // repositório compartilhado da conta (D68); ausente = nenhum
  tipoPlano?: PlanoConta // informado pelo usuário (D90); ausente = não informado
}

// Repositório compartilhado da conta (D68): o endereço https e a cópia local que o Mãozinha mantém.
export interface RepoCompartilhado {
  url: string   // só https, sem senha nem token dentro
  pasta: string // onde fica a cópia; nunca dentro das pastas das contas nem dos dados do Mãozinha
}

// Como está a cópia do repositório compartilhado (D68). Só na memória do main; nada disto é salvo.
export type SituacaoCompartilhado = 'baixando' | 'em-dia' | 'sem-conexao' | 'erro'

export interface EstadoCompartilhado {
  perfilId: PerfilId
  repoId: string | null        // a pasta da cópia na lateral; null antes do primeiro download
  situacao: SituacaoCompartilhado
  alteracoes: string[]         // arquivos alterados que ainda não foram enviados (até 200)
  atras: number                // novidades no servidor que ainda não vieram
  aFrente: number              // commits locais que ainda não subiram
  ultimaAtualizacao: number | null // última vez que falou com o servidor (ms)
  mensagem: string | null      // o erro em português, ou o aviso ("envie antes de atualizar")
  ocupado: boolean             // baixando ou enviando agora
}

// Git e GitHub de uma conta (C1, D42). Vira variável de ambiente; a Lousa não escreve gitconfig.
export interface GitDaConta {
  nome: string | null   // autor dos commits (GIT_AUTHOR_NAME e GIT_COMMITTER_NAME)
  email: string | null  // GIT_AUTHOR_EMAIL e GIT_COMMITTER_EMAIL
  githubProprio: boolean // login do gh e do git separados, numa pasta da Lousa
}

export interface StatusConta {
  logado: boolean
  email: string | null
  plano: string | null  // subscriptionType do auth status
  erro: string | null   // ex.: 'Claude Code não encontrado'
}

export interface PerfilComConta extends Perfil { conta: StatusConta }

export interface Posicao { x: number; y: number }
export interface Caixa extends Posicao { largura: number; altura: number }

// Pasta onde os quadros trabalham (D13: sem moldura na lousa; aparece no cabeçalho do quadro).
export interface Repo {
  id: string
  nome: string        // nome da pasta
  caminho: string     // absoluto, como o usuário escolheu
  perfilPadraoId: PerfilId // última conta usada nesta pasta: só sugestão, cada quadro tem a sua
  copia?: Copia       // pasta que é cópia separada (worktree) de outra (T10, D18)
  compartilhadoDe?: PerfilId // cópia do repositório compartilhado desta conta (D68): só ela abre quadro aqui
}

// Cópia separada de um repositório (git worktree) com branch própria (T10, D18).
export interface Copia {
  origemId: string    // pasta original
  branch: string      // 'lousa/<apelido>'
  apelido: string     // 'claude-3': nome da pasta da cópia
}

// O que a cópia tem para juntar na pasta original (T11, D19)
export interface ResumoCopia {
  branch: string        // 'lousa/claude-3'
  branchAlvo: string    // branch atual da pasta original (onde o merge cai)
  commits: number       // commits da cópia que a original ainda não tem
  arquivos: Array<{ caminho: string; mais: number; menos: number }> // até 200
  totalArquivos: number
  pendente: boolean     // a cópia tem alteração sem commit (não entra no merge)
}

// O que aconteceu com a cópia ao fechar o último quadro dela (ou tirá-la da lista).
/** R3.16: branches `lousa/*` de copias que ja se foram, ja juntadas na pasta original. */
export interface BranchesDaPasta { repoId: string; nome: string; branches: string[] }
export type FimDaCopia =
  | { copia: 'nenhuma' }                                  // a pasta não era cópia, ou ainda tem quadros
  | { copia: 'apagada' }
  | { copia: 'branchGuardada'; branch: string }           // pasta apagada; commits ficaram na branch
  | { copia: 'mantida'; caminho: string; motivo: string } // tinha alteração não salva: nada apagado

// Diferença de um arquivo da cópia, para ver antes de juntar (T22, D31).
export interface LinhaDiff {
  tipo: 'trecho' | 'mais' | 'menos' | 'igual' // trecho = início de um bloco (@@ do git)
  texto: string
}
export interface DiffArquivo {
  linhas: LinhaDiff[] // até 3000
  cortada: boolean    // o arquivo tinha mais linhas de diferença
}

export type TipoQuadro = 'terminal' | 'agente' // 'agente' digita o CLI do provedor da conta (claude ou codex)

export interface Quadro {
  id: string
  repoId: string
  perfilId: PerfilId  // conta DESTE quadro (quem paga); trocar = quadros:trocarConta, a conversa vai junto (D14)
  tipo: TipoQuadro
  titulo: string      // nome interno; a tela mostra a pasta (D14)
  caixa: Caixa        // posição e tamanho na lousa
  sessaoId?: string   // conversa do Claude neste quadro (agente): o Lousa escolhe e retoma com --resume
  modelo?: Modelo     // agente Claude: escolhido no cabeçalho (T19.1); abre com --model
  esforco?: Esforco   // agente Claude: abre com --effort
  modeloCodex?: string        // agente Codex: um modelo que a conta lista (T48.7); abre com -m
  esforcoCodex?: EsforcoCodex // agente Codex: abre com -c model_reasoning_effort
  papel?: string      // nome no time de agentes ("Revisor"), até 40 letras (T29.1)
  kanban?: boolean    // agente: segue o KANBAN.md do projeto (A22); ausente = quadro de antes, usa o que já existe
  celular?: boolean   // agente Claude: abre com --remote-control, para mandar prompt pelo app do Claude no celular (A33, D71)
  dormindo?: boolean  // agente hibernado (R3.13, D62): sem claude.exe ate o Sidney acordar; a conversa fica
  projeto?: string    // repoId do projeto em que o agente mexe, achado sozinho numa pasta que nao e projeto (D65)
}

export interface Viewport { x: number; y: number; zoom: number }

// Pastas na lateral (T7.1). A tela sempre fala em repoId + caminho relativo com '/' ('' = a pasta do repo).
export interface ItemArquivo { nome: string; pasta: boolean }

export type ComoAbrir = 'leitor' | 'fora' | 'descobrir' // descobrir = o main olha os primeiros bytes

export interface ConteudoArquivo {
  tipo: 'texto' | 'binario' | 'grande' // grande = acima de 2 MB, não carrega
  texto: string        // '' quando não é texto
  tamanho: number      // bytes
  podeAbrirFora: boolean // documento ou mídia; script e executável nunca
}

export type Abertura = { onde: 'fora' } | { onde: 'leitor'; conteudo: ConteudoArquivo }

export type AlvoTerminal =
  | { tipo: 'quadro'; quadroId: string }
  | { tipo: 'login'; perfilId: PerfilId }

// O que o agente do quadro diz pelo Program Status Protocol (OSC 7501, T8.1, D16)
export type EstadoAgente = 'trabalhando' | 'esperando' | 'terminou' | 'parado' | 'erro'
export type MotivoEspera = 'permissao' | 'pergunta' | 'login'
export interface AvisoAgente {
  estado: EstadoAgente
  motivo?: MotivoEspera // só quando esperando
  mensagem?: string     // texto curto do Claude (ex.: o que terminou)
}

// O que o agente diz pela linha de status (statusLine) do Claude Code (T17.1, D24)
export const ESFORCOS = ['low', 'medium', 'high', 'xhigh', 'max'] as const // `claude --help` 2.1.304
export type Esforco = (typeof ESFORCOS)[number]
// Modelo e esforco escolhidos no quadro (T19.1, D25): aliases do CLI (`--model`, `/model`). Cada
// alias aponta sempre para a versao mais nova da familia; familia nova = uma linha aqui.
export const MODELOS = ['fable', 'opus', 'sonnet', 'haiku'] as const
export type Modelo = (typeof MODELOS)[number]
// O Codex tem um nivel a mais (models_cache.json da conta, Codex 0.175) e modelos com nome livre (T48.7)
export const ESFORCOS_CODEX = [...ESFORCOS, 'ultra'] as const
export type EsforcoCodex = (typeof ESFORCOS_CODEX)[number]
/** O nome de um modelo do Codex ("gpt-6.3-astra"): vai na linha de comando, entao so letra, numero, ponto e traco. */
export const FORMATO_MODELO_CODEX = /^[a-z0-9][a-z0-9._-]{0,63}$/
/** Um modelo que a conta Codex lista: nome e niveis, nada mais do arquivo. */
export interface ModeloCodex { id: string; nome: string; esforcos: EsforcoCodex[]; padrao: EsforcoCodex | null }
export interface AjusteAgente {
  modelo?: Modelo; esforco?: Esforco; kanban?: boolean; celular?: boolean // kanban: A24; celular: A33
  modeloCodex?: string; esforcoCodex?: EsforcoCodex // T48.7
}
/** agora = reabriu com a troca; aoVivo = trocou sem reabrir (esforco, D70); quandoParar = espera o agente; naAbertura = vale ao abrir. */
export type QuandoAjusta = 'agora' | 'aoVivo' | 'quandoParar' | 'naAbertura'
/** Compactar sozinho ao fim da tarefa (A17): escolha da engrenagem, que a tela conta ao main. */
export interface PrefCompactar { ligado: boolean; limite: number }  // limite em % usado
/** A pasta do projeto onde o agente salvou por ultimo (A16); `relativo` com '/', '' = a raiz. */
export interface OndeEscreve { quadroId: string; repoId: string; relativo: string }
/** Colega que o proprio agente pediu (A19): nome no time e a tarefa que ele recebe. */
export interface ColegaPedido { papel: string; tarefa: string }
/** `paralelo` (A21): o agente ia usar subagentes; a pergunta e se o usuario quer ver em quadros. */
export interface PedidoColegas { pedidoId: string; quadroId: string; nome: string; colegas: ColegaPedido[]; paralelo: boolean }
/** novo = mostrar a pergunta; encerrado = respondido, vencido ou o agente fechou: tirar da tela. */
export type AvisoPedidoColegas = { tipo: 'novo'; pedido: PedidoColegas } | { tipo: 'encerrado'; pedidoId: string }
export interface Limite { usado: number; zeraEm: number | null }  // usado 0-100; zeraEm em ms
export interface PainelAgente {
  modelo: { id: string; nome: string } | null
  esforco: EsforcoCodex | null // o Claude so usa os de Esforco; 'ultra' so vem do Codex
  /** usado 0-100; null antes da 1ª mensagem. tokens: da ultima chamada (0 sem dado). */
  contexto: { usado: number; tamanho: number; tokens?: number } | null
  limites: { cincoHoras: Limite | null; semana: Limite | null } | null // null = conta sem plano
  quando: number
}

/** Uso da sessao (5 h) e da semana de uma conta: o painel mais novo de qualquer agente dela (T20.1). */
export interface UsoConta {
  perfilId: PerfilId
  cincoHoras: Limite | null
  semana: Limite | null
  quando: number // quando o dado chegou
}

export interface EstadoSalvo {        // %APPDATA%\lousa-ia\estado.json
  versao: 2           // 1 = lousa com molduras, migrada ao carregar (estado/migrar.ts)
  perfis: Record<PerfilId, { nome?: string; cor?: string; raizes?: string[]; provedor?: Provedor; criada?: boolean; git?: GitDaConta; pastaLivre?: string; compartilhado?: RepoCompartilhado; tipoPlano?: PlanoConta }>
  // só o que o usuário mudou; criada = conta criada pelo app (a pasta pode estar vazia)
  repos: Repo[]
  quadros: Quadro[]
  viewport: Viewport
  ultimoPerfilId: PerfilId | null
  notas?: Nota[]      // notas soltas na lousa (T26, D34); ausente = nenhuma
  vistas?: VistaSalva[] // arrumações guardadas (T27, D35); ausente = nenhuma
  ligacoes?: Ligacao[] // linhas do time de agentes (T28, D39); ausente = nenhuma
  sites?: QuadroSite[] // quadros de site (CG-D, D91); ausente = nenhum
}

// Quadro de site (CG-D, D91): um site de IA numa janela do main. Nao e um `Quadro`: sem pasta, conta de CLI, terminal, MCP nem time.
export const SITE_IDS = ['chatgpt', 'deepseek', 'gemini', 'claude', 'copilot', 'perplexity', 'grok', 'lechat', 'qwen'] as const
export type SiteId = (typeof SITE_IDS)[number]
export interface QuadroSite {
  id: string
  qual: SiteId       // qual site; a URL e os dominios moram no main (sites/lista.ts), a tela nunca manda
  conta: string      // apelido do login ('pessoal', 'trabalho'): mesmo site + mesmo apelido dividem a sessao
  caixa: Caixa
  dormindo?: boolean // pagina fechada para liberar memoria; abre de novo ao mostrar
}

// Linha do time de agentes (T28, D39): "o `de` entrega para o `para`".
export type ModoLigacao = 'automatico' | 'perguntar'
export interface Ligacao {
  id: string
  de: string          // quadroId que entrega
  para: string        // quadroId que recebe
  modo: ModoLigacao   // nova nasce 'automatico' (D39)
  pausada?: boolean
  /** Colega pedido pelo agente (criar_colegas): reaproveitado quando livre; a linha oferece "excluir". */
  pedida?: boolean
}

/**
 * O que aconteceu numa linha quando o `de` terminou (T30.1): passou o trabalho; espera o seu ok
 * (modo perguntar); parou no freio de 3 repasses seguidos; ou o `para` estava fechado.
 * `ligacao` vem quando ela mudou (o freio a pausa).
 */
export type TipoRepasse = 'repassou' | 'perguntar' | 'limite' | 'descartado'
export interface EventoRepasse {
  ligacaoId: string
  tipo: TipoRepasse
  para: string        // nome do colega que recebe, para o rótulo
  ligacao?: Ligacao
}

/**
 * Juntar o time (T31.1): as cópias na ordem de entrega, uma por vez. Para no primeiro erro
 * (conflito ou a original suja); cópia com alteração sem commit fica de fora e segue.
 */
export interface ResultadoJuntarTime {
  juntadas: Array<{ apelido: string; branchAlvo: string }>
  semNovidade: string[] // apelidos sem commit novo
  deFora: string[]      // apelidos com alteração sem commit (puladas)
  parou: {
    quadroId: string    // quadro da cópia: se for agente, "Pedir ao agente para resolver" (D30)
    apelido: string
    branch: string
    branchAlvo: string
    erro: string
  } | null
  faltam: string[]      // apelidos que nem foram tentados depois da parada
}

/** Colega criado pela bolinha do time (T28.3): o quadro, a copia nova (ou null) e a linha. */
export interface ColegaNovo {
  quadro: Quadro
  repo: Repo | null
  ligacao: Ligacao
}

// Arrumação guardada da lousa (T27, D35): câmera + lugar de cada quadro e nota que existia.
export interface VistaSalva {
  id: string
  nome: string        // até 60 letras; o mesmo nome substitui a anterior
  viewport: Viewport
  caixas: Record<string, Caixa> // id do quadro ou da nota -> caixa
}

// Nota solta na lousa (T26, D34): texto markdown, sem pasta nem conta.
export interface Nota {
  id: string
  texto: string       // até 20 mil letras
  caixa: Caixa
}

export interface EstadoTela {
  perfis: PerfilComConta[]
  repos: Repo[]
  quadros: Quadro[]
  viewport: Viewport
  vistas?: VistaSalva[] // T27; o main sempre manda (vazia = [])
  ligacoes?: Ligacao[] // T28; o main sempre manda (vazia = [])
  sites?: QuadroSite[] // CG-D; o main sempre manda (vazia = [])
}
