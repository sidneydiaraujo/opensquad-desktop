// O que o cabecalho do quadro de site diz da pagina (CG-D2b): carregando, o titulo, erro, ou o aviso curto de que um
// link foi para o navegador. Puro: o evento do main (so o dado) entra, o texto sai.
import type { EventoSite } from '../../../../shared/ipcSite'

export interface PaginaSite {
  situacao: 'carregando' | 'pronto' | 'erro'
  titulo: string | null
  /** O aviso "Link aberto no navegador" vale ate este instante (ms); null = sem aviso. */
  foraAte: number | null
}

/** Quanto tempo o aviso do link fica no cabecalho. */
export const AVISO_FORA_MS = 4000

export const PAGINA_INICIAL: PaginaSite = { situacao: 'carregando', titulo: null, foraAte: null }

/** O evento do main aplicado a pagina. `fora-da-lista` nao muda a situacao: so liga o aviso (a pagina ficou onde estava). */
export function aplicarEvento(antes: PaginaSite | undefined, evento: EventoSite, agora: number): PaginaSite {
  const base = antes ?? PAGINA_INICIAL
  if (evento.situacao === 'fora-da-lista') {
    const jaAvisando = base.foraAte !== null && base.foraAte > agora
    return { ...base, titulo: evento.titulo ?? base.titulo, foraAte: jaAvisando ? base.foraAte : agora + AVISO_FORA_MS }
  }
  return { situacao: evento.situacao, titulo: evento.titulo, foraAte: base.foraAte }
}

export type TomDaFrase = 'neutro' | 'aviso' | 'erro'

/** A frase da linha de baixo do cabecalho. */
export function fraseDaPagina(pagina: PaginaSite, agora: number, dormindo: boolean): { texto: string; tom: TomDaFrase } {
  if (dormindo) return { texto: 'Dormindo', tom: 'neutro' }
  if (pagina.foraAte !== null && pagina.foraAte > agora) return { texto: 'Link aberto no navegador', tom: 'aviso' }
  if (pagina.situacao === 'erro') return { texto: 'Não carregou · tente recarregar', tom: 'erro' }
  if (pagina.situacao === 'carregando') return { texto: 'Carregando…', tom: 'neutro' }
  return { texto: pagina.titulo?.trim() || 'Pronto', tom: 'neutro' }
}
