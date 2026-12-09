// A aba da conta no alto do quadro (F5a): letra na bolinha, nome da conta e, em cinza, o provedor.
import type { Perfil } from '../../../shared/model'

export interface AbaDaConta {
  letra: string
  nome: string
  /** "Claude" ou "Codex"; vazio quando a conta do quadro nao foi encontrada. */
  provedor: string
  /** Conta padrao: bolinha cheia; as outras, so o contorno (como o P e o E da foto). */
  cheia: boolean
}

const NOME_DO_PROVEDOR = { claude: 'Claude', codex: 'Codex' } as const

/** "Codex Pessoal" vira "Pessoal" e o "Codex" sozinho (a conta padrao) vira "Principal": o provedor ja aparece ao lado. */
export function abaDaConta(perfil: Pick<Perfil, 'nome' | 'provedor' | 'ehPadrao'> | undefined): AbaDaConta {
  if (!perfil) return { letra: '?', nome: 'conta não encontrada', provedor: '', cheia: false }
  const provedor = NOME_DO_PROVEDOR[perfil.provedor]
  const semProvedor = perfil.nome.replace(new RegExp(`^${provedor}\\b\\s*`, 'i'), '').trim()
  const nome = semProvedor || 'Principal'
  return { letra: nome.charAt(0).toUpperCase(), nome, provedor, cheia: perfil.ehPadrao }
}
