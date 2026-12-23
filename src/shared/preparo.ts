// O agente esta abrindo (Fatia 51): o que a tela mostra por cima do terminal ate ele ficar pronto.
//  abrindo    o programa ainda nao apareceu
//  confiando  ele perguntou se a pasta e de confianca e o Mãozinha esta respondendo
//  ligando    o programa apareceu; faltam ferramentas e conversa
//  pronto     pode usar
//  aberto     o Mãozinha nao sabe o que ele quer (login, erro, pergunta nova): mostra o terminal
import type { AvisoAgente } from './model'

export type FasePreparo = 'abrindo' | 'confiando' | 'ligando' | 'pronto' | 'aberto'

/** Ainda com a tela de preparo por cima. */
export const preparando = (fase: FasePreparo | null): boolean => fase === 'abrindo' || fase === 'confiando' || fase === 'ligando'

/** O que `terminais.abrir` devolve. `preparo` = null quando nao ha agente abrindo (login, ja aberto). */
export interface TerminalAberto {
  terminalId: string
  bufferInicial: string
  aviso: AvisoAgente | null
  preparo: FasePreparo | null
}

export const IPC_PREPARO = {
  mostrar: 'preparo:mostrar',
  mudou: 'preparo:mudou', // evento main -> tela: { terminalId, fase }
} as const

export interface ApiPreparo {
  /** "Ver o terminal": tira a tela de preparo e para de responder pelo usuario. */
  mostrar(terminalId: string): Promise<void>
  /** Devolve a funcao que cancela a inscricao. */
  aoMudar(cb: (terminalId: string, fase: FasePreparo) => void): () => void
}
