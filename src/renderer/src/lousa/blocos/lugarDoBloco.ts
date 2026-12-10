// Onde um bloco novo nasce (F19): os blocos ficam sempre atras dos quadros (nosDeBlocos.ts), entao um bloco
// criado pelo Ctrl+K ou desenhado em cima de um terminal (ou de um site) sumiria atras dele. Se cobrir algum,
// vai para o lugar livre mais perto, como o template (lugarDoTemplate.ts). O frame fica onde foi desenhado:
// ele existe para cercar coisas. Puro.
import type { TipoBlocoNovo } from '../foco'
import { lugarLivre } from '../../../../shared/lugar'
import type { Caixa } from '../../../../shared/model'

function cobre(a: Caixa, b: Caixa): boolean {
  return a.x < b.x + b.largura && b.x < a.x + a.largura && a.y < b.y + b.altura && b.y < a.y + a.altura
}

/** A caixa do bloco novo: a pedida, ou a mais perto sem cobrir nenhum quadro. `movida` diz se saiu do lugar. */
export function lugarDoBloco(tipo: TipoBlocoNovo, caixa: Caixa, quadros: Caixa[]): { caixa: Caixa; movida: boolean } {
  if (tipo === 'frame' || !quadros.some((q) => cobre(caixa, q))) return { caixa, movida: false }
  const p = lugarLivre(quadros, { x: caixa.x, y: caixa.y }, caixa)
  return { caixa: { ...caixa, x: p.x, y: p.y }, movida: true }
}
