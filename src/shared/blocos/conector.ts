// Conector padrao e linha repetida (T39.4, movidos para o shared na T40.1): a tela usa no gesto e o main ao ligar
// o bloco ao agente que ele abriu. Puro.
import type { Conector, DesenhoPonta, Ponta, PontaLivre, PontaPresa } from '../blocos'

/** Bola, losango e traco marcam a ponta, mas nao dizem para onde a seta vai (Fatia 53). */
const aponta = (d: DesenhoPonta | undefined): boolean => d === undefined || d === 'seta' || d === 'aberta'

/** Para onde a seta aponta, para quem a le (o agente, o "Organizar", o ramo guardado). */
export function sentido(c: Pick<Conector, 'setas' | 'pontaDe' | 'pontaPara'>): Conector['setas'] {
  const inicio = (c.setas === 'inicio' || c.setas === 'ambas') && aponta(c.pontaDe)
  const fim = (c.setas === 'fim' || c.setas === 'ambas') && aponta(c.pontaPara)
  if (inicio && fim) return 'ambas'
  if (inicio) return 'inicio'
  if (fim) return 'fim'
  return c.setas === 'ambas' ? 'nenhuma' : c.setas
}

/** Os dois blocos de uma seta, na ordem em que ela se le; null se uma ponta e terminal ou esta solta. */
export function deParaBlocos(c: Conector): { de: string; para: string } | null {
  if (c.de.tipo !== 'bloco' || c.para.tipo !== 'bloco') return null
  return sentido(c) === 'inicio' ? { de: c.para.id, para: c.de.id } : { de: c.de.id, para: c.para.id }
}

export const presa = (p: Ponta): p is PontaPresa => p.tipo !== 'livre'

/** A mesma ponta presa ao mesmo lugar (bloco ou terminal); ponta solta nunca e igual a outra. */
const mesmoAlvo = (a: Ponta, b: Ponta): boolean => presa(a) && presa(b) && a.tipo === b.tipo && a.id === b.id

/** So os campos da ponta (nada de fora entra no documento). */
function copiaDaPonta(p: Ponta): Ponta {
  if (p.tipo === 'livre') return { tipo: 'livre', x: p.x, y: p.y } satisfies PontaLivre
  return { tipo: p.tipo, id: p.id, ...(p.lado ? { lado: p.lado, ...(p.em === undefined ? {} : { em: p.em }) } : {}) }
}

/** Seta nova nasce no automatico: o lugar fixo so existe quando o usuario prende a ponta depois. */
const semLado = (p: Ponta): Ponta => copiaDaPonta(p.tipo === 'livre' ? p : { tipo: p.tipo, id: p.id })

/**
 * Quem nunca vira seta: terminal com terminal (e a linha do time, D39) e um bloco ligado nele mesmo.
 */
export function ligacaoProibida(de: Ponta, para: Ponta): 'terminais' | 'mesmo' | null {
  if (de.tipo === 'quadro' && para.tipo === 'quadro') return 'terminais'
  return mesmoAlvo(de, para) ? 'mesmo' : null
}

/** Conector novo com o padrao do gesto; se uma ponta e quadro, tracejado (desenho de "contexto"). */
export function conectorPadrao(id: string, de: Ponta, para: Ponta): Conector {
  const contexto = de.tipo === 'quadro' || para.tipo === 'quadro'
  return {
    id,
    de: semLado(de),
    para: semLado(para),
    cor: 'cinza',
    // solta numa das pontas, a curva automatica nao tem lado para seguir: nasce reta
    estilo: presa(de) && presa(para) ? 'curvo' : 'reto',
    traco: contexto ? 'tracejado' : 'cheio',
    setas: 'fim',
    origem: { de: 'usuario' },
  }
}

/** Ja existe conector com as mesmas pontas na mesma direcao (`menos`: o proprio, ao religar). */
export function jaLigados(conectores: readonly Conector[], de: Ponta, para: Ponta, menos?: string): boolean {
  return conectores.some((c) => c.id !== menos && mesmoAlvo(c.de, de) && mesmoAlvo(c.para, para))
}

/**
 * O conector com a ponta trocada: cor, estilo, rotulo e dobra ficam. Se o bloco de uma ponta mudou, a seta passa a
 * ser do usuario: uma seta de agente religada por ele tem de valer para o alcance (D81), senao pareceria ligada sem
 * o agente ler nada.
 */
export function religado(c: Conector, novas: { de?: Ponta; para?: Ponta }): Conector {
  const de = novas.de ? copiaDaPonta(novas.de) : c.de
  const para = novas.para ? copiaDaPonta(novas.para) : c.para
  const mudou = !mesmoAlvo(de, c.de) || !mesmoAlvo(para, c.para)
  // presa a mao, a seta deixa de ser a do "Organizar" (Fatia 53)
  const { auto: _auto, ...resto } = c
  return { ...resto, de, para, origem: mudou ? { de: 'usuario' } : c.origem }
}
