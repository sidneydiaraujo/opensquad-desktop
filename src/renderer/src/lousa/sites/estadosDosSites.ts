// O que cada pagina de site esta fazendo (CG-D2b): um ouvinte so do evento do main para todos os quadros, e uma
// loja pequena que o cabecalho de cada quadro le (useSyncExternalStore). So o dado: nada de objeto de evento.
import { useSyncExternalStore } from 'react'
import type { EventoSite } from '../../../../shared/ipcSite'
import { aplicarEvento, PAGINA_INICIAL, type PaginaSite } from './estadoSite'

const paginas = new Map<string, PaginaSite>()
const assinantes = new Set<() => void>()

const avisar = (): void => {
  for (const f of [...assinantes]) f()
}

/** O evento do main entra na loja. */
export function registrarEventoDeSite(evento: EventoSite): void {
  paginas.set(evento.id, aplicarEvento(paginas.get(evento.id), evento, Date.now()))
  avisar()
}

/** O quadro fechou ou dormiu: a pagina que voltar comeca de "Carregando…". */
export function esquecerPaginaDeSite(id: string): void {
  if (paginas.delete(id)) avisar()
}

const assinar = (cb: () => void): (() => void) => {
  assinantes.add(cb)
  return () => assinantes.delete(cb)
}

export function usePaginaDoSite(id: string): PaginaSite {
  return useSyncExternalStore(assinar, () => paginas.get(id) ?? PAGINA_INICIAL)
}
