// Por para dormir (D112): o que se perde ao fechar o terminal agora. Funcao pura; quem pergunta e o BotaoDormir.
import type { AvisoAgente, TipoQuadro } from '../../../shared/model'

/** A pergunta antes de dormir; null = nada se perde, dorme no clique. */
export function perguntaAntesDeDormir(tipo: TipoQuadro, aviso: AvisoAgente | undefined): string | null {
  if (tipo === 'terminal') return 'O que estiver rodando neste terminal para, e ele volta vazio, na mesma pasta.'
  if (aviso?.estado === 'trabalhando') return 'Ele está no meio de uma tarefa, e ela para aqui. Ao acordar, a conversa volta e você pede para ele continuar.'
  if (aviso?.estado === 'esperando') return 'Ele espera uma resposta sua, e a pergunta se perde. Ao acordar, a conversa volta e você pede para ele continuar.'
  return null
}
