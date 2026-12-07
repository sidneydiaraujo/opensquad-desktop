import { useCallback, useState } from 'react'
import { outroModo, propsDoModo, type ModoLousa, type PropsModo } from './modoLousa'
import { useTeclasLousa } from './useTeclasLousa'

export interface ModoDaLousa {
  modo: ModoLousa
  /** Espalhe no <ReactFlow>. */
  flow: PropsModo
  /** Classe da area da lousa: o cursor acompanha o modo. */
  classe: string
  /** Os dois botoes do modo na barra de ferramentas (0.4.19). */
  definir(modo: ModoLousa): void
}

/**
 * Tecla V (T38.6): seta ou mao. Comeca em mover (o de hoje) e nao e salvo entre sessoes.
 * A tecla so vale com foco na lousa (o useTeclasLousa ja ignora terminal, campo e bloco em edicao).
 */
export function useModoLousa(): ModoDaLousa {
  const [modo, setModo] = useState<ModoLousa>('mover')
  const alternar = useCallback(() => setModo(outroModo), [])
  useTeclasLousa({ alternarModo: alternar })
  return { modo, flow: propsDoModo(modo), classe: `modo-${modo}`, definir: setModo }
}
