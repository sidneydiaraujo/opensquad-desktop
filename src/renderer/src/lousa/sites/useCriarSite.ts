// "Abrir chat" do Novo quadro (CG-D2b, D91): o main guarda o quadro de site no lugar livre mais perto de onde a
// janelinha nasceu (a mesma posicao do quadro comum) e a tela o poe na lousa.
import type { Dispatch, SetStateAction } from 'react'
import type { EstadoTela, Posicao, SiteId } from '../../../../shared/model'
import { comSiteNovo } from './estadoSites'

export function useCriarSite(
  novo: { lousa: Posicao } | null,
  setEstado: Dispatch<SetStateAction<EstadoTela | null>>,
  fechar: () => void,
): (qual: SiteId, apelido: string) => Promise<void> {
  return async (qual, apelido) => {
    if (!novo) return
    const site = await window.lousa.site.criar(qual, apelido, novo.lousa)
    setEstado((e) => e && comSiteNovo(e, site))
    fechar()
  }
}
