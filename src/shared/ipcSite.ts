// O que a tela enxerga em `window.lousa.site` (CG-D, D91): quadros de site (ChatGPT, DeepSeek, Gemini).
// Regra igual a do ipc.ts: so tipos de ./model, nenhum import de runtime. O ipc.ts esta no teto de linhas.
// A tela nunca manda URL: manda o `qual` (enum) ao criar e depois so o `id`. URL e dominios vivem no main.
import type { Caixa, Posicao, QuadroSite, SiteId } from './model'

export const IPC_SITE = {
  criar: 'site:criar',
  remover: 'site:remover',
  mover: 'site:mover',
  mostrar: 'site:mostrar',
  esconder: 'site:esconder',
  dormir: 'site:dormir',
  recarregar: 'site:recarregar',
  estado: 'site:estado', // evento main -> tela
} as const

/** Onde a view fica em cima da tela, em pixels CSS da janela. */
export interface RetanguloSite {
  x: number
  y: number
  largura: number
  altura: number
}

export type SituacaoSite = 'carregando' | 'pronto' | 'erro' | 'fora-da-lista'

/** O que a pagina esta fazendo. `fora-da-lista`: a pagina tentou ir a um endereco recusado (abriu no navegador, se http/https). */
export interface EventoSite {
  id: string
  situacao: SituacaoSite
  titulo: string | null
}

export interface SiteApi {
  /** `conta` e um apelido (minusculas, numeros e hifen, 1 a 30). Sem `posicao`, entra ao lado dos outros quadros. */
  criar(qual: SiteId, conta: string, posicao?: Posicao): Promise<QuadroSite>
  /** Fecha a pagina e apaga o quadro (o login do apelido continua guardado na sessao). */
  remover(id: string): Promise<void>
  /** Salva a caixa do quadro na lousa. */
  mover(id: string, caixa: Caixa): Promise<void>
  /** Poe a view em cima do retangulo (cria a pagina na primeira vez e acorda a que dormia). `zoom` preso entre 0,25 e 3. */
  mostrar(id: string, retangulo: RetanguloSite, zoom: number): Promise<void>
  /** Some sem perder a pagina. */
  esconder(id: string): Promise<void>
  /** Fecha a pagina e libera a memoria (marca `dormindo`). */
  dormir(id: string): Promise<void>
  recarregar(id: string): Promise<void>
  /** Estado da pagina do quadro (so o dado). Devolve a funcao que cancela. */
  aoEstado(cb: (evento: EventoSite) => void): () => void
}
