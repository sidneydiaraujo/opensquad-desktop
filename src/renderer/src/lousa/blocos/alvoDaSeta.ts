// O bloco ou terminal debaixo do mouse enquanto se puxa uma seta (T39.4, Fatia 49), e o brilho que diz "vai ligar aqui".
import type { Ponta, PontaPresa } from '../../../../shared/blocos'
import { ligacaoProibida } from '../../../../shared/blocos/conector'
import type { Posicao } from '../../../../shared/model'
import { TEXTO_QUADRO_QUADRO } from '../despachoLinha'

export type Sob = { id: string; tipo: 'bloco' | 'quadro' } | null | 'fora'

/** O no debaixo do ponteiro; 'fora' quando o ponteiro esta num painel (controles, minimapa, barra) ou fora da lousa. */
export function noSobPonteiro(ponto: Posicao): Sob {
  // a camada de desenhar, as alcas e as proprias linhas ficam por cima dos blocos: conta o que esta embaixo delas
  const alvo = document.elementsFromPoint(ponto.x, ponto.y).find((e) => !e.closest('.camada-desenho, .alca-seta, .rotulo-conector, .react-flow__edges'))
  if (!alvo || !alvo.closest('.react-flow') || alvo.closest('.react-flow__panel')) return 'fora'
  const no = alvo.closest<HTMLElement>('.react-flow__node')
  const id = no?.dataset.id
  if (!no || !id || no.classList.contains('react-flow__node-ancora')) return null
  if (no.classList.contains('react-flow__node-bloco')) return { id, tipo: 'bloco' }
  if (no.classList.contains('react-flow__node-quadro')) return { id, tipo: 'quadro' }
  return 'fora'
}

const ACESO = 'alvo-da-seta'

/** Acende so este no (null apaga). Direto na classe: acompanha o mouse sem redesenhar a lousa. */
export function acenderAlvo(id: string | null): void {
  for (const el of document.querySelectorAll(`.${ACESO}`)) if ((el as HTMLElement).dataset.id !== id) el.classList.remove(ACESO)
  if (id) document.querySelector(`.react-flow__node[data-id="${CSS.escape(id)}"]`)?.classList.add(ACESO)
}

export const TEXTO_MESMO_BLOCO = 'As duas pontas não podem ficar no mesmo bloco.'

/** Por que a ponta nao pode ficar aqui (a frase do aviso); null = pode. */
export function motivoDoNao(outra: Ponta, alvo: PontaPresa): string | null {
  const nao = ligacaoProibida(outra, alvo)
  return nao === 'terminais' ? TEXTO_QUADRO_QUADRO : nao === 'mesmo' ? TEXTO_MESMO_BLOCO : null
}
