// O que a tela enxerga em `window.lousa.blocos` (T37.3). Saiu do ipc.ts pelo teto de linhas.
// Regra igual a do ipc.ts: so tipos, nenhum import de runtime.
import type { DocumentoBlocos } from './blocos'
import type { Op, Recusa } from './blocos/ops'

export interface RespostaAplicar {
  /** O que desfaz as operacoes aceitas, a ultima primeiro. */
  inversas: Op[]
  recusadas: Recusa[]
  /** Frase para mostrar ao usuario quando a chamada inteira foi recusada (so leitura, documento cheio). */
  aviso?: string
}

/** Blocos do espaco de planejamento (F1): o main e o dono do documento; a tela manda operacoes com ids e valores. */
export interface ApiBlocos {
  /** O documento inteiro, uma vez ao abrir; depois a tela segue por `aoMudar`. `aviso` = o que aconteceu ao carregar. */
  listar(): Promise<{ doc: DocumentoBlocos; soLeitura: boolean; aviso: string | null }>
  /** Ate 200 operacoes por chamada; recusa uma a uma e devolve o motivo. */
  aplicar(ops: Op[]): Promise<RespostaAplicar>
  /** As operacoes que o main aceitou (de qualquer janela). Devolve a funcao que cancela. */
  aoMudar(cb: (ops: Op[]) => void): () => void
}
