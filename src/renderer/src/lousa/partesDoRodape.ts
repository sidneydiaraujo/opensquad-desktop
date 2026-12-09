// Rodape do agente (F5b): o que aparece a esquerda do campo "Escrever para ...". Funcao pura; o desenho e de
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

/** Quantas mensagens prontas cabem no rodape ao lado do campo (a foto tem duas). */
export const PRONTAS_NO_RODAPE = 2

export interface EntradaRodape {
  tipo: TipoQuadro
  provedor: Provedor | undefined
  encerrado: boolean
  dormindo: boolean
  aviso: AvisoAgente | undefined
  /** As mensagens prontas guardadas, a mais recente primeiro (useMensagens). */
  mensagens: string[]
}

export interface PartesDoRodape {
  /** Respostas a pergunta em aberto (substituem as prontas). */
  respostas: RespostaRapida[]
  /** Mensagens prontas: o clique poe o texto no campo, como na barra de varios quadros. */
  prontas: string[]
}

/**
 * O que o rodape mostra; null = sem rodape. So agente com terminal aberto ou dormindo (terminal comum nao tem
 * rodape: hoje ele nao tem respostas rapidas). Dormindo: so o campo (escrever acorda; a pergunta pendente some
 * ate acordar). Pedido de permissao do Claude: "1. Sim" e "3. Não". Outra espera (pergunta com opcoes que o app
 * nao conhece, login): so o campo, para uma pronta nao cair no meio de um menu. No resto, as prontas.
 */
export function partesDoRodape(e: EntradaRodape): PartesDoRodape | null {
  if (e.tipo !== 'agente' || e.encerrado) return null
  if (e.dormindo) return { respostas: [], prontas: [] }
  if (e.aviso?.estado === 'esperando') {
    const conhecida = e.aviso.motivo === 'permissao' && e.provedor === 'claude'
    return { respostas: conhecida ? RESPOSTAS_DA_PERMISSAO : [], prontas: [] }
  }
  return { respostas: [], prontas: e.mensagens.slice(0, PRONTAS_NO_RODAPE) }
}
