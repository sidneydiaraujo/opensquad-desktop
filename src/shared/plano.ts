// Plano da conta (D90): o selo GRATIS aparece so quando a conta e gratis. Regra pura, sem Node.
import type { PerfilComConta, PlanoConta } from './model'

export const DICA_GRATIS =
  'Conta grátis: limite curto, e o que você manda pode treinar o modelo. Não use com dado de cliente.'

/** `subscriptionType` cru do Claude -> plano. Desconhecido ou vazio = null (nao sabemos). */
export function planoDaConta(subscriptionType: string | null | undefined): PlanoConta | null {
  const tipo = (subscriptionType ?? '').trim().toLowerCase()
  if (tipo === 'free') return 'gratis'
  if (tipo === 'pro' || tipo === 'max' || tipo === 'team' || tipo === 'enterprise') return 'pago'
  return null
}

/** O que o usuario informou vence; sem isso, so a conta Claude tem como descobrir sozinha. */
export function planoDoPerfil(p: PerfilComConta): PlanoConta | null {
  if (p.tipoPlano) return p.tipoPlano
  return p.provedor === 'claude' ? planoDaConta(p.conta.plano) : null
}
