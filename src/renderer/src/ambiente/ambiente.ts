// O que cada um deixa na tela (Fatia 54). Guarda-se quem esta ESCONDIDO: um botao que nascer numa versao nova aparece para
// todo mundo. A "tela limpa" (olho do mapa) esconde tudo por um tempo sem mexer nessa escolha, e nao sobrevive ao fechar.
import { useSyncExternalStore } from 'react'
import { gravarPreferencia, lerPreferencia } from '../preferencias/loja'
import { TODOS_OS_ELEMENTOS, type IdElemento } from './elementos'

const CHAVE = 'lousa.ambiente'

export interface Ambiente {
  /** A escolha guardada. */
  escondidos: ReadonlySet<IdElemento>
  limpa: boolean
}

/** Texto estragado, nome repetido ou que nao existe mais: ignora so o que nao presta. Puro. */
export function escondidosDoTexto(texto: string | null): Set<IdElemento> {
  try {
    const cru: unknown = JSON.parse(texto ?? '[]')
    return new Set(Array.isArray(cru) ? TODOS_OS_ELEMENTOS.filter((id) => cru.includes(id)) : [])
  } catch {
    return new Set()
  }
}

/** Puro: o elemento aparece agora? */
export const apareceEm = (a: Ambiente, id: IdElemento): boolean => !a.limpa && !a.escondidos.has(id)

let atual: Ambiente | null = null
const ouvintes = new Set<() => void>()

export function ambienteAtual(): Ambiente {
  atual ??= { escondidos: escondidosDoTexto(lerPreferencia(CHAVE)), limpa: false }
  return atual
}

function por(novo: Ambiente): void {
  atual = novo
  ouvintes.forEach((f) => f())
}

/** Mexer na escolha sai da tela limpa: senao a mudanca nao se veria. */
export function mostrarElementos(ids: readonly IdElemento[], mostrar: boolean): void {
  const escondidos = new Set(ambienteAtual().escondidos)
  for (const id of ids) {
    if (mostrar) escondidos.delete(id)
    else escondidos.add(id)
  }
  gravarPreferencia(CHAVE, JSON.stringify([...escondidos]))
  por({ escondidos, limpa: false })
}

export const alternarTelaLimpa = (): void => por({ ...ambienteAtual(), limpa: !ambienteAtual().limpa })

/** So para teste: volta a ler da preferencia. */
export const esquecerAmbiente = (): void => void (atual = null)

const assinar = (f: () => void): (() => void) => {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}
export const useAmbiente = (): Ambiente => useSyncExternalStore(assinar, ambienteAtual)

/** Pergunta por elemento. Quem nao aparece nem e montado: nao desenha, nao anima e nao escuta nada. */
export function useNaTela(): (id: IdElemento) => boolean {
  const a = useAmbiente()
  return (id) => apareceEm(a, id)
}
