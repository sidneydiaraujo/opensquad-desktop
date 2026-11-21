// Textos da secao "Compartilhado" da lateral (D68), puros.
import type { EstadoCompartilhado } from '../../../shared/model'

/** "agora", "há 3 min", "há 2 h", "há 4 dias". */
export function tempoDesde(quando: number, agora: number): string {
  const min = Math.floor(Math.max(0, agora - quando) / 60_000)
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  const horas = Math.floor(min / 60)
  if (horas < 24) return `há ${horas} h`
  const dias = Math.floor(horas / 24)
  return `há ${dias} ${dias === 1 ? 'dia' : 'dias'}`
}

const plural = (n: number, um: string, varios: string): string => `${n} ${n === 1 ? um : varios}`

/** A linha de estado embaixo do titulo da secao. */
export function textoDoEstado(e: EstadoCompartilhado, agora: number): string {
  if (e.ocupado) return 'Falando com o servidor…'
  const ultima = e.ultimaAtualizacao === null ? 'ainda sem atualização' : `última atualização ${tempoDesde(e.ultimaAtualizacao, agora)}`
  if (e.situacao === 'sem-conexao') return `Sem conexão (a VPN está ligada?) · ${ultima}`
  if (e.situacao === 'erro') return e.mensagem ?? 'Algo falhou'
  const partes = [e.ultimaAtualizacao === null ? 'Ainda sem atualização' : `Atualizado ${tempoDesde(e.ultimaAtualizacao, agora)}`]
  if (e.alteracoes.length > 0) partes.push(plural(e.alteracoes.length, 'alteração para enviar', 'alterações para enviar'))
  if (e.aFrente > 0) partes.push(plural(e.aFrente, 'envio pendente', 'envios pendentes'))
  if (e.atras > 0) partes.push(plural(e.atras, 'novidade no servidor', 'novidades no servidor'))
  return e.mensagem ? `${partes.join(' · ')}. ${e.mensagem}` : partes.join(' · ')
}

/** Ha o que enviar: arquivo alterado ou commit que ainda nao subiu. */
export const temEnvio = (e: EstadoCompartilhado): boolean => e.alteracoes.length > 0 || e.aFrente > 0
