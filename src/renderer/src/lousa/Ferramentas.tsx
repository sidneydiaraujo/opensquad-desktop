// O que flutua sobre a lousa para criar e navegar: zoom, barra vertical e a camada da ferramenta armada.
import { useCallback } from 'react'
import { BarraFerramentas } from './barra/BarraFerramentas'
import { CamadaDesenho } from './blocos/CamadaDesenho'
import { CamadaSeta } from './blocos/CamadaSeta'
import type { useBlocos } from './blocos/useBlocos'
import { ControleZoom } from './ControleZoom'
import { PorCimaDaLousa } from './esquema/PorCimaDaLousa'
import type { ModoDaLousa } from './useModoLousa'

/** Zoom no canto de baixo, a barra vertical na borda esquerda (0.4.19) e a camada de desenhar bloco (0.4.20). */
export function Ferramentas({ modo, blocos, aoNovoQuadro }: { modo: ModoDaLousa; blocos: ReturnType<typeof useBlocos>; aoNovoQuadro(): void }): React.JSX.Element {
  const { armar } = modo
  const desarmar = useCallback(() => armar(null), [armar])
  return (
    <>
      <ControleZoom />
      <BarraFerramentas
        modo={modo.modo}
        aoMudarModo={modo.definir}
        armada={modo.armada}
        aoArmar={armar}
        aoNovoQuadro={aoNovoQuadro}
        aoDesfazer={blocos.desfazer}
        aoRefazer={blocos.refazer}
      />
      <PorCimaDaLousa base={blocos.base} doc={blocos.doc} />
      {modo.armada === 'seta' && <CamadaSeta aoCriar={blocos.criarSeta} aoSair={desarmar} />}
      {modo.armada && modo.armada !== 'seta' && <CamadaDesenho tipo={modo.armada} aoCriar={blocos.criarNaCaixa} aoSair={desarmar} />}
    </>
  )
}
