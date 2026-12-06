// Conector padrao e linha repetida (T39.4, movidos para o shared na T40.1): a tela usa no gesto e o main ao ligar
// o bloco ao agente que ele abriu. Puro.
import type { Conector, Ponta } from '../blocos'

/** Conector novo com o padrao do gesto; se uma ponta e quadro, tracejado (desenho de "contexto"). */
export function conectorPadrao(id: string, de: Ponta, para: Ponta): Conector {
  const contexto = de.tipo === 'quadro' || para.tipo === 'quadro'
  return {
    id,
    de: { tipo: de.tipo, id: de.id },
    para: { tipo: para.tipo, id: para.id },
    cor: 'cinza',
    estilo: 'curvo',
    traco: contexto ? 'tracejado' : 'cheio',
    setas: 'fim',
    origem: { de: 'usuario' },
  }
}

/** Ja existe conector com as mesmas pontas na mesma direcao. */
export function jaLigados(conectores: readonly Conector[], de: Ponta, para: Ponta): boolean {
  return conectores.some((c) => c.de.tipo === de.tipo && c.de.id === de.id && c.para.tipo === para.tipo && c.para.id === para.id)
}
