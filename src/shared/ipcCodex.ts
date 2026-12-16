// O que a tela enxerga em `window.lousa.codex` (T48.7): os modelos que a conta do quadro Codex lista.
// Mesma regra do ipc.ts: so tipos e os nomes dos canais. A tela manda so o id do quadro; o main acha a conta.
import type { ModeloCodex } from './model'

export const IPC_CODEX = {
  modelos: 'codex:modelos',
} as const

export interface ApiCodex {
  /** Os modelos da conta do quadro, na ordem do Codex; vazio se a conta ainda nao tem a lista. */
  modelos(quadroId: string): Promise<ModeloCodex[]>
}
