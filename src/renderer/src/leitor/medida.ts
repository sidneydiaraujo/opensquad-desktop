// O tamanho da pagina HTML no leitor (D116). Puro. "Computador" da a pagina a largura de um computador mesmo num painel
// estreito, e encolhe o desenho para caber: sem isso o prototipo cairia no desenho de celular e nao pareceria o do navegador.
import { gravarPreferencia, lerPreferencia } from '../preferencias/loja'

export type JeitoDaPagina = 'computador' | 'celular'

export const LARGURA_COMPUTADOR = 1366
const CELULAR = { largura: 390, altura: 844 }

export interface Medida {
  largura: number
  altura: number
  escala: number
}

export function medidaDaPagina(jeito: JeitoDaPagina, area: { largura: number; altura: number }): Medida {
  if (jeito === 'celular') {
    const escala = Math.min(1, area.largura / CELULAR.largura, area.altura / CELULAR.altura)
    return { ...CELULAR, escala }
  }
  const largura = Math.max(area.largura, LARGURA_COMPUTADOR)
  const escala = area.largura / largura
  return { largura, altura: area.altura / escala, escala }
}

const CHAVE = 'lousa.leitor.pagina'
/** A pagina abre na tela toda, como numa aba do navegador, ate a pessoa preferir o painel. */
export const lerPaginaAmpla = (): boolean => lerPreferencia(CHAVE) !== 'painel'
export const gravarPaginaAmpla = (ampla: boolean): void => gravarPreferencia(CHAVE, ampla ? 'ampla' : 'painel')
