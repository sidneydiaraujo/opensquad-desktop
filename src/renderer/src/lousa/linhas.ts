// Linhas do time de agentes na lousa (T28.2, D39): de ligacao salva para aresta do React Flow.
// Funcoes puras; as regras de quem pode ligar ficam em shared/time.ts.
import { MarkerType, type Edge } from '@xyflow/react'
import type { AvisoAgente, ColegaNovo, EstadoTela, Ligacao, PerfilId, Provedor, Quadro } from '../../../shared/model'
import { ligacoesValidas, mesmaPasta, timeDe, type DadosTime } from '../../../shared/time'

/** Quantas cores de time existem em tokens.css (--time-1 a --time-5). */
export const CORES_DE_TIME = 5

export interface DadosLinha extends Record<string, unknown> {
  ligacao: Ligacao
  cor: number          // 1 a CORES_DE_TIME
  mesmaPasta: boolean  // os dois na mesma pasta: podem se atrapalhar (linha ambar)
  dormindo: boolean    // o quadro que recebe esta hibernado (R3.13)
}
export type ArestaTime = Edge<DadosLinha, 'time'>

export const BOLINHA_SAIDA = 'saida'
export const BOLINHA_ENTRADA = 'entrada'

export function dadosDaTela(e: EstadoTela): DadosTime {
  const provedores: Record<PerfilId, Provedor> = {}
  for (const p of e.perfis) provedores[p.id] = p.provedor
  return { quadros: e.quadros, repos: e.repos, ligacoes: e.ligacoes ?? [], provedores }
}

/**
 * Cor de cada time: os times em ordem do seu primeiro quadro na lousa, uma cor para cada, em
 * roda. Time novo entra no fim e nao muda a cor dos que ja existiam.
 */
function coresDosTimes(quadros: Quadro[], ligacoes: Ligacao[]): Map<string, number> {
  const cores = new Map<string, number>()
  let proxima = 0
  for (const q of quadros) {
    if (cores.has(q.id) || !ligacoes.some((l) => l.de === q.id || l.para === q.id)) continue
    const cor = (proxima++ % CORES_DE_TIME) + 1
    for (const id of timeDe(ligacoes, q.id)) cores.set(id, cor)
  }
  return cores
}

/**
 * Colega pedido pelo agente que acabou a tarefa (terminou ou dormindo, 09/11): a linha oferece
 * "excluir". Parado nao conta: o colega recem-aberto fica parado ate a tarefa chegar.
 */
export function colegaLivre(d: DadosLinha | undefined, estadoDoColega: AvisoAgente['estado'] | undefined): boolean {
  return !!d?.ligacao.pedida && (d.dormindo || estadoDoColega === 'terminou')
}

/** Cor da linha (e da seta): pausada fica apagada; mesma pasta, ambar; senao a do time. */
export function corDaLinha(d: DadosLinha): string {
  if (d.ligacao.pausada) return 'var(--tinta-3)'
  return d.mesmaPasta ? 'var(--esp)' : `var(--time-${d.cor})`
}

function classeDaLinha(d: DadosLinha): string {
  const classes = ['linha-time', `linha-time-cor-${d.cor}`]
  if (d.ligacao.pausada) classes.push('linha-time-pausada')
  else if (d.mesmaPasta) classes.push('linha-time-mesma-pasta')
  return classes.join(' ')
}

export function montarArestas(e: EstadoTela): ArestaTime[] {
  const ligacoes = e.ligacoes ?? []
  const cores = coresDosTimes(e.quadros, ligacoes)
  return ligacoes.map((ligacao) => {
    const data = {
      ligacao,
      cor: cores.get(ligacao.de) ?? 1,
      mesmaPasta: mesmaPasta(e.quadros, ligacao.de, ligacao.para),
      dormindo: !!e.quadros.find((q) => q.id === ligacao.para)?.dormindo,
    }
    return {
      id: ligacao.id,
      type: 'time',
      source: ligacao.de,
      target: ligacao.para,
      sourceHandle: BOLINHA_SAIDA,
      targetHandle: BOLINHA_ENTRADA,
      className: classeDaLinha(data),
      markerEnd: { type: MarkerType.ArrowClosed, color: corDaLinha(data), width: 18, height: 18 },
      data,
    }
  })
}

/** O quadro trocou de conta: a tela tira as linhas que o main tambem tirou. */
export function comContaTrocada(e: EstadoTela, novo: Quadro): EstadoTela {
  const depois = { ...e, quadros: e.quadros.map((q) => (q.id === novo.id ? novo : q)) }
  return { ...depois, ligacoes: ligacoesValidas(dadosDaTela(depois)) }
}

/** O quadro dormiu ou acordou (D112); igual ao que ja esta: o mesmo estado, sem redesenhar. */
export function comSono(e: EstadoTela, id: string, dormindo: boolean): EstadoTela {
  if (!e.quadros.some((q) => q.id === id && !!q.dormindo !== dormindo)) return e
  return { ...e, quadros: e.quadros.map((q) => (q.id === id ? { ...q, dormindo } : q)) }
}

/** Troca uma linha (ajustada) ou tira (null). */
export function comLigacao(e: EstadoTela, id: string, nova: Ligacao | null): EstadoTela {
  const ligacoes = e.ligacoes ?? []
  if (!nova) return { ...e, ligacoes: ligacoes.filter((l) => l.id !== id) }
  const existe = ligacoes.some((l) => l.id === id)
  return { ...e, ligacoes: existe ? ligacoes.map((l) => (l.id === id ? nova : l)) : [...ligacoes, nova] }
}

/**
 * Colega criado pela bolinha (T28.3): o quadro, a copia nova (se houver) e a linha entram juntos.
 * Colega reaproveitado pelo lider (09/11): o quadro ja existe e so troca (papel novo).
 */
export function comColega(e: EstadoTela, c: ColegaNovo): EstadoTela {
  if (e.quadros.some((q) => q.id === c.quadro.id)) {
    return comLigacao({ ...e, quadros: e.quadros.map((q) => (q.id === c.quadro.id ? c.quadro : q)) }, c.ligacao.id, c.ligacao)
  }
  const novaPasta = c.repo && !e.repos.some((r) => r.id === c.repo?.id) ? [c.repo] : []
  const depois = { ...e, repos: [...e.repos, ...novaPasta], quadros: [...e.quadros, c.quadro] }
  return comLigacao(depois, c.ligacao.id, c.ligacao)
}
