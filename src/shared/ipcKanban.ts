// O que a tela enxerga em `window.lousa.kanban` (Fatia 47, D97): o kanban ao vivo da etiqueta do quadro.
// Mesma regra do ipc.ts: so tipos e os nomes dos canais, nenhum import de runtime (o ipc.ts esta no teto).
// A tela manda so o id do quadro; o main resolve o projeto, o KANBAN.md e os nomes dos cards. Nunca um caminho.

export const IPC_KANBAN = {
  ler: 'kanban:ler',
  mudou: 'kanban:mudou', // evento main -> tela: { chave }
} as const

/** Indice em ETAPAS (src/main/kanban/kanban.ts): 0 Pendente ... 4 Bloqueado, 5 Aguardando commit, 6 Concluido. */
export type IndiceEtapa = 0 | 1 | 2 | 3 | 4 | 5 | 6

/** Quanto tempo o card ficou numa etapa (a ultima, ainda aberta, conta ate agora). */
export interface PassagemEtapa {
  etapa: IndiceEtapa
  /** Hora em que entrou (ms desde 1970). */
  desde: number
}

/** Um card do KANBAN.md com o que o main lembrou dele (historico). */
export interface CardVivo {
  /** Numero do ticket: ordem de nascimento no projeto, nunca reaproveitado. */
  num: number
  /** Nome do terminal no card (`**nome**`). */
  nome: string
  tarefa: string
  /** `· skill: <nome>`; ausente = o agente faz sozinho. */
  skill?: string
  /** `· motivo: ...` (so faz sentido em Bloqueado). */
  motivo?: string
  etapa: IndiceEtapa
  /** Hora em que o card apareceu (ms). */
  nasceu: number
  /** Cada etapa por onde passou, em ordem; vazia = tempo desconhecido (ja estava la quando o main comecou a ver). */
  etapas: PassagemEtapa[]
  /** Hora em que chegou em Concluido (ms); ausente = ainda andando. */
  fim?: number
}

/** Um terminal cujos cards entram na etiqueta: o proprio quadro e os ligados a ele por linha do time. */
export interface TerminalDoKanban {
  quadroId: string
  /** O nome que ele usa nos cards (nomeDoCard: papel, apelido da copia ou titulo). */
  nome: string
}

export interface PainelKanban {
  /** Identifica o kanban (hash do caminho): o evento `mudou` traz a mesma chave. null = sem kanban. */
  chave: string | null
  /** O kanban deste agente esta ligado (quadro.kanban, ou o projeto ja tem um nos quadros de antes da A22). */
  ligado: boolean
  /** Este quadro primeiro, depois os ligados a ele que usam o mesmo kanban. */
  terminais: TerminalDoKanban[]
  /** Cards ainda no arquivo que nao estao em Concluido, em ordem de nascimento (todos os nomes; a tela filtra). */
  ativos: CardVivo[]
  /** Concluidos, do mais recente ao mais antigo (os do arquivo e os que o historico guardou; ate 100). */
  concluidos: CardVivo[]
}

export interface ApiKanban {
  /** O painel do kanban do quadro; tambem faz o main comecar a seguir o arquivo. */
  ler(quadroId: string): Promise<PainelKanban>
  /** O KANBAN.md de `chave` mudou: peca de novo com `ler`. Devolve a funcao que cancela. */
  aoMudar(cb: (chave: string) => void): () => void
}
