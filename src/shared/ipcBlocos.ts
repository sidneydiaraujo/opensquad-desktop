// O que a tela enxerga em `window.lousa.blocos` (T37.3). Saiu do ipc.ts pelo teto de linhas.
// Regra igual a do ipc.ts: so tipos, nenhum import de runtime. O canal novo da F4 mora aqui (o ipc.ts esta no teto).
import type { DocumentoBlocos } from './blocos'
import type { Op, Recusa } from './blocos/ops'

export interface RespostaAplicar {
  /** O que desfaz as operacoes aceitas, a ultima primeiro. */
  inversas: Op[]
  recusadas: Recusa[]
  /** Frase para mostrar ao usuario quando a chamada inteira foi recusada (so leitura, documento cheio). */
  aviso?: string
}

/** Mandar blocos ao agente (F4, T40.2). */
export const IPC_BLOCOS_ENVIAR = 'blocos:enviar'

/** PNG de um frame para a area de transferencia do Windows (Fatia 53): a tela nao tem permissao de escrever imagem nela. */
export const IPC_BLOCOS_COPIAR_IMAGEM = 'blocos:copiarImagem'
export const MAIOR_PNG = 60_000_000

export interface RespostaEnviar {
  /** Quadros que receberam (ou que vao receber quando pararem, no Claude). */
  enviados: string[]
  /** Frase para o topo da lousa: grande demais, quadro fechado, Codex, nenhum agente. null = tudo certo. */
  aviso: string | null
}

/** Blocos do espaco de planejamento (F1): o main e o dono do documento; a tela manda operacoes com ids e valores. */
export interface ApiBlocos {
  /** O documento inteiro, uma vez ao abrir; depois a tela segue por `aoMudar`. `aviso` = o que aconteceu ao carregar. */
  listar(): Promise<{ doc: DocumentoBlocos; soLeitura: boolean; aviso: string | null }>
  /** Ate 200 operacoes por chamada; recusa uma a uma e devolve o motivo. */
  aplicar(ops: Op[]): Promise<RespostaAplicar>
  /** As operacoes que o main aceitou (de qualquer janela). Devolve a funcao que cancela. */
  aoMudar(cb: (ops: Op[]) => void): () => void
  /** Manda a selecao (ids de bloco) aos agentes (ids de quadro), com a frase do usuario. O main monta o texto. */
  enviar(blocoIds: string[], quadroIds: string[], pedido?: string): Promise<RespostaEnviar>
  /** false = o main nao reconheceu a imagem. */
  copiarImagem(png: Uint8Array): Promise<boolean>
}
