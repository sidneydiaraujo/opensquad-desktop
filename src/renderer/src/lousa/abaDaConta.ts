// A aba da conta no alto do quadro (F5a): letra na bolinha, nome da conta e, em cinza, o provedor.
import { NOME_DO_PROVEDOR, type Perfil } from '../../../shared/model'

export interface AbaDaConta {
  letra: string
  nome: string
  /** "Claude", "Codex" ou "OpenCode"; vazio quando a conta do quadro nao foi encontrada. */
  provedor: string
  /** Conta paga do bolso de quem usa: bolinha cheia; conta do trabalho, so o contorno (o P e o E da foto). */
  cheia: boolean
}

/**
 * Conta do trabalho (quem paga e a empresa ou o cliente), reconhecida pelo nome: o perfil nao guarda quem paga.
 * Ser a conta padrao (~/.claude, ~/.codex) nao diz nada: muita gente usa a padrao para a empresa e uma
 * `~/.claude-pessoal` para si (a foto: "Pessoal" cheia, "Empresa" vazada).
 */
const CONTA_DO_TRABALHO = /(^|[^\p{L}])(empresa|trabalho|work|job|corp|firma|cliente)([^\p{L}]|$)/iu

/**
 * "Codex Pessoal" vira "Pessoal": o provedor ja aparece ao lado. A conta padrao do Codex e do OpenCode (o nome e so o
 * provedor) fica com o nome do provedor: chamar as tres padrao de "Principal" confundia no Novo quadro.
 */
export function abaDaConta(perfil: Pick<Perfil, 'nome' | 'provedor'> | undefined): AbaDaConta {
  if (!perfil) return { letra: '?', nome: 'conta não encontrada', provedor: '', cheia: false }
  const provedor = NOME_DO_PROVEDOR[perfil.provedor]
  const semProvedor = perfil.nome.replace(new RegExp(`^${provedor}\\b\\s*`, 'i'), '').trim()
  const nome = semProvedor || provedor
  return { letra: nome.charAt(0).toUpperCase(), nome, provedor, cheia: !CONTA_DO_TRABALHO.test(perfil.nome) }
}
