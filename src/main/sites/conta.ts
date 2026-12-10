// Conta de um quadro de site (CG-D, D91): um apelido curto, nao um login. Puro.
import { SITE_IDS, type SiteId } from '../../shared/model'

const FORMATO_APELIDO = /^[a-z0-9-]{1,30}$/

/** Minusculas, numeros e hifen, de 1 a 30. */
export function contaValida(apelido: unknown): apelido is string {
  return typeof apelido === 'string' && FORMATO_APELIDO.test(apelido)
}

export function siteValido(qual: unknown): qual is SiteId {
  return typeof qual === 'string' && (SITE_IDS as readonly string[]).includes(qual)
}

/**
 * A sessao do Electron do quadro: mesmo site + mesmo apelido dividem o login; apelidos diferentes
 * nunca se veem; nenhum ve os cookies do Mãozinha (que usa a sessao padrao). `persist:` guarda no disco.
 */
export function particaoDoSite(qual: SiteId, conta: string): string {
  if (!siteValido(qual) || !contaValida(conta)) throw new Error('Site ou apelido inválido')
  return `persist:site-${qual}-${conta}`
}
