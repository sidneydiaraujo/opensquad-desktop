// Controle de zoom no canto de baixo a esquerda (F10, foto inicio.png): uma ilha com "-", a porcentagem, "+" e
// "encaixar tudo". Mesmo comportamento do <Controls> do React Flow que ele troca: as mesmas classes
// (`react-flow__controls`, `-zoomin`, `-zoomout`, `-fitview`) e os mesmos nomes dos botoes, que as provas e a regra
// da gaveta fixa (lousa.css) procuram.
import { Panel, useReactFlow, useStore } from '@xyflow/react'
import type { JSX } from 'react'
import '../estilos/minimapa.css'
import { useNaTela } from '../ambiente/ambiente'
import { Icone } from '../componentes/Icone'
import { textoZoom } from './zoomTexto'

// so o numero sai do store: mexer na vista (arrastar) nao redesenha o controle, so mudar o zoom
const zoomAtual = (s: { transform: [number, number, number] }): number => s.transform[2]
const noMinimo = (s: { transform: [number, number, number]; minZoom: number }): boolean => s.transform[2] <= s.minZoom
const noMaximo = (s: { transform: [number, number, number]; maxZoom: number }): boolean => s.transform[2] >= s.maxZoom

/** Sem nenhum dos quatro na tela, nem escuta o zoom (Fatia 54). */
export function ControleZoom(): JSX.Element | null {
  const naTela = useNaTela()
  const algum = (['zoom-menos', 'zoom-valor', 'zoom-mais', 'zoom-ajustar'] as const).some(naTela)
  return algum ? <Zoom naTela={naTela} /> : null
}

function Zoom({ naTela }: { naTela: ReturnType<typeof useNaTela> }): JSX.Element {
  const { zoomIn, zoomOut, fitView } = useReactFlow()
  const zoom = useStore(zoomAtual)
  const minimo = useStore(noMinimo)
  const maximo = useStore(noMaximo)
  const nomes = useStore((s) => s.ariaLabelConfig)
  return (
    <Panel position="bottom-left" className="react-flow__controls controle-zoom" data-sobre-lousa aria-label={nomes['controls.ariaLabel']}>
      {naTela('zoom-menos') && (
        <button
          type="button"
          className="controle-zoom-botao react-flow__controls-zoomout"
          title={nomes['controls.zoomOut.ariaLabel']}
          aria-label={nomes['controls.zoomOut.ariaLabel']}
          disabled={minimo}
          onClick={() => void zoomOut()}
        >
          <Icone nome="menos" />
        </button>
      )}
      {naTela('zoom-valor') && (
        <span className="controle-zoom-texto" aria-live="off">
          {textoZoom(zoom)}
        </span>
      )}
      {naTela('zoom-mais') && (
        <button
          type="button"
          className="controle-zoom-botao react-flow__controls-zoomin"
          title={nomes['controls.zoomIn.ariaLabel']}
          aria-label={nomes['controls.zoomIn.ariaLabel']}
          disabled={maximo}
          onClick={() => void zoomIn()}
        >
          <Icone nome="mais" />
        </button>
      )}
      {naTela('zoom-ajustar') && (
        <button
          type="button"
          className="controle-zoom-botao react-flow__controls-fitview"
          title={nomes['controls.fitView.ariaLabel']}
          aria-label={nomes['controls.fitView.ariaLabel']}
          onClick={() => void fitView()}
        >
          <Icone nome="ajustar" />
        </button>
      )}
    </Panel>
  )
}
