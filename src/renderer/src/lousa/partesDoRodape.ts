// Rodape do agente (F5b, D114): os atalhos de um clique embaixo do terminal. Funcao pura; o desenho e de
// RodapeQuadro.tsx e quadro-rodape.css.
import type { AvisoAgente, Provedor, TipoQuadro } from '../../../shared/model'

/** Uma resposta que o app ja conhece: o rotulo da pilula e as teclas que ela manda ao terminal. */
export interface RespostaRapida {
  rotulo: string
  teclas: string
}

/**
 * O pedido de permissao do Claude Code e um menu numerado: 1 = sim, 3 = nao (a 2 e "sim, e nao perguntar de
 * novo", que fica para quem olha o terminal). Apertar o numero escolhe na hora, sem Enter.
 */
export const RESPOSTAS_DA_PERMISSAO: RespostaRapida[] = [
  { rotulo: '1. Sim', teclas: '1' },
  { rotulo: '3. Não', teclas: '3' },
]

/** Quantas mensagens prontas cabem no rodape; num quadro estreito elas encolhem com reticencias. */
export const PRONTAS_NO_RODAPE = 3

export interface EntradaRodape {
  tipo: TipoQuadro
  provedor: Provedor | undefined
  /** Encerrado ou dormindo. */
  semTerminal: boolean
  aviso: AvisoAgente | undefined
  /** As mensagens prontas guardadas, a mais recente primeiro (useMensagens). */
  mensagens: string[]
}

export interface PartesDoRodape {
  /** Respostas a pergunta em aberto (substituem as prontas). */
  respostas: RespostaRapida[]
  /** Mensagens prontas: o clique poe o texto na caixa do agente, sem enviar. */
  prontas: string[]
  /** As prontas aparecem apagadas: agora o texto cairia no meio de um menu do agente. */
  desligadas: boolean
}

/**
 * O que o rodape mostra; null = sem rodape. So agente com terminal aberto (o comum nao tem atalhos). Pedido de permissao
 * do Claude: "1. Sim" e "3. Não". Outra espera (pergunta com opcoes que o app nao conhece, login): as prontas apagadas, e
 * nao escondidas, porque o rodape sumir mudaria a altura do terminal e o agente redesenharia tudo.
 */
export function partesDoRodape(e: EntradaRodape): PartesDoRodape | null {
  if (e.tipo !== 'agente' || e.semTerminal) return null
  const esperando = e.aviso?.estado === 'esperando'
  if (esperando && e.aviso?.motivo === 'permissao' && e.provedor === 'claude') {
    return { respostas: RESPOSTAS_DA_PERMISSAO, prontas: [], desligadas: false }
  }
  const prontas = e.mensagens.slice(0, PRONTAS_NO_RODAPE)
  return prontas.length === 0 ? null : { respostas: [], prontas, desligadas: esperando }
}
