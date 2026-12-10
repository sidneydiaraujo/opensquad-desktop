// A lista de quadros de site no estado da tela (CG-D2b): o que muda quando um nasce, some ou dorme. Puro.
import type { EstadoTela, QuadroSite } from '../../../../shared/model'

export const comSiteNovo = (e: EstadoTela, site: QuadroSite): EstadoTela => ({
  ...e,
  sites: [...(e.sites ?? []).filter((s) => s.id !== site.id), site],
})

export const semSite = (e: EstadoTela, id: string): EstadoTela => ({ ...e, sites: (e.sites ?? []).filter((s) => s.id !== id) })

/** Marca ou desmarca o sono; sem mudar nada, devolve o mesmo estado (a lousa nao redesenha a toa). */
export function comSono(e: EstadoTela, id: string, dormindo: boolean): EstadoTela {
  const sites = e.sites ?? []
  const alvo = sites.find((s) => s.id === id)
  if (!alvo || !!alvo.dormindo === dormindo) return e
  const novo: QuadroSite = { ...alvo }
  if (dormindo) novo.dormindo = true
  else delete novo.dormindo
  return { ...e, sites: sites.map((s) => (s.id === id ? novo : s)) }
}
