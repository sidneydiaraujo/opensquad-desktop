// O que a tela enxerga em `window.lousa.preferencias` (Fatia 46). Mesma regra do ipcSite.ts: so tipos de
// ./preferencias, nenhum outro import; o ipc.ts esta no teto de linhas e so aponta para ca. Os nomes dos canais
// ficam no objeto IPC (ipc.ts); a tela manda so a chave (da lista fechada) e o valor em texto.
import type { ChavePreferencia, Preferencias } from './preferencias'

export interface ApiPreferencias {
  /** Tudo o que o main tem; `existe` falso = primeira abertura (o arquivo ainda nao foi escrito): hora de migrar. */
  ler(): Promise<{ existe: boolean; valores: Preferencias }>
  /** Primeira abertura: leva o que havia no antigo armazenamento da tela; so preenche o que falta e grava na hora. */
  migrar(valores: Preferencias): Promise<void>
  /** Muda uma chave. Responde quando o valor ja esta no disco (o main junta gravacoes seguidas). */
  gravar(chave: ChavePreferencia, valor: string): Promise<void>
  /** Botao Salvar: grava o que estiver pendente agora e descarrega o armazenamento do navegador. */
  salvar(): Promise<void>
}
