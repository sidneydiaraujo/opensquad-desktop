import { createElement, useCallback, useState, type JSX } from 'react'
import { BotaoModo } from './BotaoModo'
import { outroModo, propsDoModo, type ModoLousa, type PropsModo } from './modoLousa'
import { useTeclasLousa } from './useTeclasLousa'

export interface ModoDaLousa {
  modo: ModoLousa
  /** Espalhe no <ReactFlow>. */
  flow: PropsModo
  /** Classe da area da lousa: o cursor acompanha o modo. */
  classe: string
  /** Vai dentro do <Controls>. */
  botao: JSX.Element
}

/**
 * Tecla V (T38.6): seta ou mao. Comeca em mover (o de hoje) e nao e salvo entre sessoes.
 * A tecla so vale com foco na lousa (o useTeclasLousa ja ignora terminal, campo e bloco em edicao).
 */
export function useModoLousa(): ModoDaLousa {
  const [modo, setModo] = useState<ModoLousa>('mover')
  const alternar = useCallback(() => setModo(outroModo), [])
  useTeclasLousa({ alternarModo: alternar })
  return {
    modo,
    flow: propsDoModo(modo),
    classe: `modo-${modo}`,
    botao: createElement(BotaoModo, { modo, aoAlternar: alternar }),
  }
}
