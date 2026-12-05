// Minimapa discreto (A34): translucido ate o mouse chegar, para nao brigar com o terminal que fica por
// baixo; o "–" o recolhe numa bolinha no canto e a escolha fica guardada neste PC. Recolhido, o mapa
// sai da arvore (nao so some): nao redesenha a cada mexida e nao pega clique de ninguem.
import { MiniMap } from '@xyflow/react'
import { useState } from 'react'
import { gravarLigada, lerLigada } from '../preferencia'
import { chamaAtencao } from './atencao'
import { corNoMapa } from './blocos/corNoMapa'
import type { NoLousa } from './nos'
import { useMapaAtencao } from './useAtencao'

export const CHAVE_MINIMAPA = 'lousa.minimapaRecolhido'

/** Minimapa com a cor da conta; quadro que pede atencao fica ambar. */
function Mapa(): React.JSX.Element {
  const mapa = useMapaAtencao()
  return (
    <MiniMap<NoLousa>
      pannable
      zoomable
      nodeColor={(no) => {
        if (no.type === 'bloco') return corNoMapa(no.data.bloco)
        return chamaAtencao(mapa.get(no.id)) ? '#f0b44c' : (no.data.perfil?.cor ?? '#555')
      }}
    />
  )
}

export function Minimapa(): React.JSX.Element {
  const [recolhido, setRecolhido] = useState(() => lerLigada(CHAVE_MINIMAPA))
  const mudar = (valor: boolean): void => {
    setRecolhido(valor)
    gravarLigada(CHAVE_MINIMAPA, valor)
  }
  if (recolhido) {
    return (
      <button
        className="minimapa-bolinha"
        title="Mostrar o minimapa"
        aria-label="Mostrar o minimapa"
        onClick={() => mudar(false)}
      >
        ▦
      </button>
    )
  }
  return (
    <div className="minimapa">
      <Mapa />
      <button
        className="minimapa-recolher"
        title="Recolher o minimapa"
        aria-label="Recolher o minimapa"
        onClick={() => mudar(true)}
      >
        –
      </button>
    </div>
  )
}
