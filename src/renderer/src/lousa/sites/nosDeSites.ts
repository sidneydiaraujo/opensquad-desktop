// Os quadros de site do estado viram nos do React Flow (CG-D2b, D91). Funcao pura. O no `site` NAO e um `quadro`:
// sem pasta, conta de CLI, terminal nem time, entao nenhum codigo de "mandar ao agente", selecao para envio,
// juntar, ampliar ou conectores o enxerga (todos filtram por `type`).
import type { Node } from '@xyflow/react'
import type { QuadroSite } from '../../../../shared/model'

export interface AcoesSite {
  remover(id: string): void
  dormir(id: string): void
  acordar(id: string): void
  recarregar(id: string): void
}

export type SiteNo = Node<{ site: QuadroSite; acoes: AcoesSite }, 'site'>

/** Sites muito pequenos nao cabem o cabecalho: o minimo da alca. */
export const MINIMO_SITE = { largura: 360, altura: 260 }

export function nosDeSites(sites: readonly QuadroSite[] | undefined, acoes: AcoesSite): SiteNo[] {
  return (sites ?? []).map((site) => ({
    id: site.id,
    type: 'site',
    position: { x: site.caixa.x, y: site.caixa.y },
    style: { width: site.caixa.largura, height: site.caixa.altura },
    dragHandle: '.cabecalho-quadro',
    data: { site, acoes },
  }))
}
