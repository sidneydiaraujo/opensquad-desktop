import { useCallback, useState } from 'react'
import type { FerramentaDeDesenho } from './foco'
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
  /** Ferramenta de criar armada (0.4.20): o proximo aperto na lousa desenha esse bloco. */
  armada: FerramentaDeDesenho | null
  /** Clicar de novo no botao aceso desarma; Esc e criar o bloco tambem. */
  armar(tipo: FerramentaDeDesenho | null): void
}

/**
 * Tecla V (T38.6): seta ou mao. Comeca em mover (o de hoje) e nao e salvo entre sessoes.
 * A tecla so vale com foco na lousa (o useTeclasLousa ja ignora terminal, campo e bloco em edicao).
 */
export function useModoLousa(): ModoDaLousa {
  const [modo, setModo] = useState<ModoLousa>('mover')
  const [armada, setArmada] = useState<FerramentaDeDesenho | null>(null)
  const alternar = useCallback(() => setModo(outroModo), [])
  const definir = useCallback((m: ModoLousa) => {
    setArmada(null)
    setModo(m)
  }, [])
  const armar = useCallback((t: FerramentaDeDesenho | null) => setArmada((atual) => (t === atual ? null : t)), [])
  // uma letra por ferramenta (Fatia 53); a mesma letra de novo larga
  useTeclasLousa({
    alternarModo: alternar,
    armarSticky: () => armar('sticky'),
    armarTexto: () => armar('texto'),
    armarForma: () => armar('forma'),
    armarSeta: () => armar('seta'),
    armarFrame: () => armar('frame'),
  })
  const classe = armada ? `modo-${modo} desenhando` : `modo-${modo}`
  return { modo, flow: propsDoModo(modo), classe, definir, armada, armar }
}
