// Regras puras do "Novo quadro" (janelas do pedido 7): o texto de cada cartao e qual passo esta "da vez".
import { NOME_DO_PROVEDOR, type Provedor } from '../../../shared/model'

/** feito: ✓ verde-claro; vez: bolinha cheia; espera: so o contorno. */
export type EstadoPasso = 'feito' | 'vez' | 'espera'

/** Qual passo esta "da vez" (1 a 3): os de antes ficam feitos, os de depois esperam. */
export function estadoDoPasso(n: number, vez: number): EstadoPasso {
  if (n < vez) return 'feito'
  return n === vez ? 'vez' : 'espera'
}

/** A linha cinza do cartao da conta: "Claude · mesma do VSCode" ou "Claude · 84% da cota" (so conta Claude tem uso). */
export function detalheDaConta(provedor: string, ehPadrao: boolean, usado: number | null, semLogin = false): string {
  const resto = semLogin ? 'sem login' : ehPadrao ? 'mesma do VSCode' : usado !== null ? `${usado}% da cota` : ''
  return resto ? `${provedor} · ${resto}` : provedor
}

/** "Agente · <IA> nesta conta": o nome da IA da conta marcada. */
export function iaDaConta(provedor: Provedor | undefined): string {
  if (provedor === undefined || provedor === 'claude') return 'Claude Code'
  return NOME_DO_PROVEDOR[provedor]
}
