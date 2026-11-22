// O que a tela enxerga em `window.lousa.compartilhado` (D68). Saiu do ipc.ts pelo teto de linhas.
// Regra igual a do ipc.ts: so tipos de ./model, nenhum import de runtime.
import type { EstadoCompartilhado } from './model'

/** Repositorio compartilhado de cada conta (D68): a copia local, a lateral e o envio por clique. */
export interface ApiCompartilhado {
  listar(): Promise<EstadoCompartilhado[]>
  /** Baixa a copia; `ficha` = pasta vazia escolhida no seletor, null = a pasta padrao. */
  conectar(perfilId: string, url: string, ficha: string | null): Promise<EstadoCompartilhado>
  /** Tira da conta e da lateral; os arquivos ficam no disco. */
  desconectar(perfilId: string): Promise<void>
  /** So le a pasta (sem rede): alteracoes, atras e a frente. */
  ler(perfilId: string): Promise<EstadoCompartilhado>
  /** O botao Atualizar: pode abrir o login da conta. */
  atualizar(perfilId: string): Promise<EstadoCompartilhado>
  /** O botao Enviar: commit com a frase e push para a branch atual. */
  enviar(perfilId: string, frase: string): Promise<EstadoCompartilhado>
  aoMudar(cb: (estado: EstadoCompartilhado) => void): () => void
}
