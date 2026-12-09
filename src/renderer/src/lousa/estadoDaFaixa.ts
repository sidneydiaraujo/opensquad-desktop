// Faixa de estado do quadro (F5a): o que ela diz (palavra, icone, detalhe) e quando aparece.
// Funcoes puras; o desenho e de FaixaEstado.tsx e quadro-estados.css.
import type { AvisoAgente, Esforco, Provedor, TipoQuadro } from '../../../shared/model'
import type { NomeIcone } from '../componentes/icones'

export type TomDaFaixa = 'trab' | 'esp' | 'ok' | 'erro'

export interface DadosFaixa {
  tom: TomDaFaixa
  palavra: string
  icone: NomeIcone
  /** Classe de estado que as provas e a capa da lousa vista de cima ja usam (`selo-*`). */
  classeSelo: string
  /** A frase do aviso (ou, sem ela, o motivo da espera); vazio quando nao ha o que dizer. */
  detalhe: string
}

const MOTIVO_DA_ESPERA = { permissao: 'pedindo permissão', pergunta: 'pergunta para você', login: 'entrar de novo' }

/** O estado do aviso do agente na faixa; null quando o agente esta parado (nada a dizer). */
export function dadosDaFaixa(aviso: AvisoAgente | undefined): DadosFaixa | null {
  if (!aviso) return null
  const frase = aviso.mensagem?.trim() ?? ''
  switch (aviso.estado) {
    case 'trabalhando':
      return { tom: 'trab', palavra: 'Trabalhando', icone: 'gira', classeSelo: 'selo-trabalhando', detalhe: frase }
    case 'esperando': {
      const motivo = aviso.motivo ? MOTIVO_DA_ESPERA[aviso.motivo] : ''
      return { tom: 'esp', palavra: 'Esperando você', icone: 'pergunta', classeSelo: 'selo-esperando', detalhe: frase || motivo }
    }
    case 'terminou':
      return { tom: 'ok', palavra: 'Pronto', icone: 'ok', classeSelo: 'selo-terminou', detalhe: frase }
    case 'erro':
      return { tom: 'erro', palavra: 'Erro', icone: 'alerta', classeSelo: 'selo-erro', detalhe: frase }
    default:
      return null
  }
}

interface EntradaFaixa {
  tipo: TipoQuadro
  provedor: Provedor | undefined
  /** Terminal encerrado ou agente hibernado: sem faixa (decisao da MATRIZ). */
  encerrado: boolean
  aviso: AvisoAgente | undefined
}

export interface PartesDaFaixa {
  /** O estado do aviso; null = faixa neutra. */
  dados: DadosFaixa | null
  /** Chip do modelo e esforco (so agente Claude). */
  modelo: boolean
  /** Anel do contexto (so agente). */
  anel: boolean
}

/**
 * O que a faixa mostra; null = sem faixa. Agente aberto: sempre (neutra, so modelo e anel, enquanto nao ha
 * estado; um agente que nao e Claude, sem estado, nao tem nada a mostrar). Terminal comum: so se um agente
 * rodando nele ja avisou o estado (o selo de antes); sem aviso, nada.
 */
export function partesDaFaixa({ tipo, provedor, encerrado, aviso }: EntradaFaixa): PartesDaFaixa | null {
  if (encerrado) return null
  const dados = dadosDaFaixa(aviso)
  const agente = tipo === 'agente'
  const modelo = agente && provedor === 'claude'
  if (!dados && !modelo) return null
  return { dados, modelo, anel: agente }
}

/** Barrinhas acesas de 0 a 4 (a foto tem 4): max e xhigh acendem as quatro; sem esforco conhecido, nenhuma. */
export function barrasDoEsforco(esforco: Esforco | null | undefined): number {
  switch (esforco) {
    case 'low':
      return 1
    case 'medium':
      return 2
    case 'high':
      return 3
    case 'xhigh':
    case 'max':
      return 4
    default:
      return 0
  }
}

export const TOTAL_DE_BARRAS = 4
