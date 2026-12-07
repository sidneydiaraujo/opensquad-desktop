// A parte fixa do contexto (A36): o que a conversa ja ocupa logo depois de abrir ou de compactar
// (instrucoes do sistema, ferramentas, conectores, skills, CLAUDE.md e o resumo). O /compact nao
// tira isso; o anel mostra esse trecho mais escuro, para "compactei e ja estou em 52%" ter explicacao.
// Funcoes puras, sem Electron.

export interface EstadoPiso {
  /** Tokens da 1a leitura depois de abrir ou de compactar; null = ainda nao medido. */
  fixo: number | null
  /** Tokens da ultima leitura. */
  ultimo: number | null
  /** true = a proxima leitura nova vira a parte fixa (recem-aberto ou acabou de compactar). */
  esperando: boolean
  /** Tokens no momento do compactar: a linha de status repete o valor velho ate a proxima chamada. */
  noCompactar: number | null
}

export const PISO_NOVO: EstadoPiso = { fixo: null, ultimo: null, esperando: true, noCompactar: null }

/** Caiu para menos da metade sem o gancho avisar (um /clear, por exemplo): recomeca dali. */
const QUEDA = 0.5

/** Uma leitura da linha de status. `tokens` <= 0 (sem dado) nao muda nada. */
export function aoLerTokens(e: EstadoPiso, tokens: number): EstadoPiso {
  if (!(tokens > 0)) return e
  if (e.esperando && tokens !== e.noCompactar) return { fixo: tokens, ultimo: tokens, esperando: false, noCompactar: null }
  if (!e.esperando && e.ultimo !== null && tokens < e.ultimo * QUEDA) return { ...e, fixo: tokens, ultimo: tokens }
  return { ...e, ultimo: tokens }
}

/** O gancho PreCompact avisou (D76): a proxima leitura diferente da de agora e a parte fixa nova. */
export function aoCompactar(e: EstadoPiso): EstadoPiso {
  return { ...e, esperando: true, noCompactar: e.ultimo }
}
