// O apelido do login de um site (CG-D2b, D91): "pessoal", "trabalho". Mesmo site + mesmo apelido dividem o
// login; apelidos diferentes nunca se veem. A regra e a do main (src/main/sites/conta.ts): minusculas, numeros e
// hifen, de 1 a 30. O main confere de novo; aqui so evita mandar o que ele recusaria.
import type { QuadroSite, SiteId } from '../../../../shared/model'

const FORMATO = /^[a-z0-9-]{1,30}$/

export const APELIDO_PADRAO = 'pessoal'
export const TAMANHO_MAXIMO_APELIDO = 30

export const apelidoValido = (texto: string): boolean => FORMATO.test(texto)

/** O que a pessoa digitou virado em apelido: sem acento, minusculas, espaco e "_" viram hifen, o resto cai. */
export function normalizarApelido(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, TAMANHO_MAXIMO_APELIDO)
}

/** Os apelidos ja usados neste site, o mais recente primeiro, sem repetir. */
export function apelidosDoSite(sites: readonly QuadroSite[], qual: SiteId): string[] {
  const vistos = new Set<string>()
  for (const s of [...sites].reverse()) if (s.qual === qual) vistos.add(s.conta)
  return [...vistos]
}

/** O ultimo apelido usado neste site; sem nenhum, "pessoal". */
export const apelidoPadrao = (sites: readonly QuadroSite[], qual: SiteId): string => apelidosDoSite(sites, qual)[0] ?? APELIDO_PADRAO

/** Os chips do passo "Login": os apelidos ja usados no site; sem nenhum, a sugestao "pessoal". */
export function chipsDoLogin(sites: readonly QuadroSite[], qual: SiteId): string[] {
  const usados = apelidosDoSite(sites, qual)
  return usados.length > 0 ? usados : [APELIDO_PADRAO]
}

/** O apelido que vale: o que foi digitado em "Outro apelido" (se deu algo), senao o chip marcado. */
export function apelidoEscolhido(chip: string, campo: string): string {
  const digitado = normalizarApelido(campo)
  return digitado !== '' ? digitado : chip
}
