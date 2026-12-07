// "Mandar ao agente" (F4, T40.3): quem recebe (so quadros agente, entre os alvos de agora) e a frase do resultado
// no topo da lousa. Puro: a tela le os quadros do React Flow e o main decide de verdade quem recebe (T40.2).
import type { Bloco } from '../../../../shared/blocos'
import type { Quadro } from '../../../../shared/model'
import { templatePorId } from '../../../../shared/templates'
import type { RespostaEnviar } from '../../../../shared/ipcBlocos'
import { quadrosPorExtenso } from '../envio'

export interface Alvo {
  id: string
  nome: string
}

/** Ate quantos nomes a frase diz; passou disso vira "4 quadros". */
const NOMES_NA_FRASE = 3

export const SEM_AGENTE = 'Para: nenhum agente. Clique num agente antes.'
export const PEDIR_AGENTE = 'Clique num agente (ou selecione com Ctrl+clique) e mande de novo.'

/** Os alvos de agora que sao agentes, na ordem dos alvos, com o titulo do quadro como nome. */
export function agentesDosAlvos(alvos: readonly string[], quadros: readonly Pick<Quadro, 'id' | 'tipo' | 'titulo'>[]): Alvo[] {
  const porId = new Map(quadros.map((q) => [q.id, q]))
  return [...new Set(alvos)].flatMap((id) => {
    const q = porId.get(id)
    return q?.tipo === 'agente' ? [{ id, nome: q.titulo.trim() || 'Agente' }] : []
  })
}

/** "Para: Claude 2, Codex 1" ou, sem agente, o pedido para clicar num. */
export function linhaPara(alvos: readonly Alvo[]): string {
  return alvos.length === 0 ? SEM_AGENTE : `Para: ${alvos.map((a) => a.nome).join(', ')}`
}

export const linhaBlocos = (n: number): string => (n === 1 ? 'A partir de 1 bloco' : `A partir de ${n} blocos`)

/** "Enviado para Claude 2" (ou "para 4 quadros"); o aviso do main vem depois, quando parte nao recebeu. */
export function fraseDoEnvio(r: RespostaEnviar, alvos: readonly Alvo[]): string {
  if (r.enviados.length === 0) return r.aviso ?? PEDIR_AGENTE
  const nomes = r.enviados.map((id) => alvos.find((a) => a.id === id)?.nome ?? id)
  const para = nomes.length <= NOMES_NA_FRASE ? nomes.join(', ') : quadrosPorExtenso(nomes.length)
  return r.aviso ? `Enviado para ${para}. ${r.aviso}` : `Enviado para ${para}`
}

/**
 * Perguntas prontas (F5, T41.4): se os blocos que vieram de template sao todos do mesmo, as 2 perguntas dele;
 * blocos do usuario no meio nao atrapalham. Dois templates misturados, ou nenhum, nao sugerem nada.
 */
export function perguntasDaSelecao(blocos: readonly Pick<Bloco, 'origem'>[]): readonly string[] {
  const ids = new Set(blocos.flatMap((b) => (b.origem.de === 'template' ? [b.origem.templateId] : [])))
  if (ids.size !== 1) return []
  const [id] = ids
  return templatePorId(id!)?.perguntas ?? []
}
