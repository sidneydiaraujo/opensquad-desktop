// Estilo inline do cartao do quadro ampliado (F8c): acompanha a vista e o tamanho da lousa para o cartao continuar
// ocupando a area entre as margens se a vista mudar de qualquer jeito (atalho de zoom, redimensionar a janela).
// Fora do ampliado devolve undefined e o selector nao assina nada (so o quadro ampliado re-renderiza com a vista).
import { useStore } from '@xyflow/react'
import type { CSSProperties } from 'react'
import { useGaveta } from '../lateral/useGaveta'
import { useGavetaFixa } from '../lateral/useGavetaFixa'
import { areaDoAmpliado, estiloDoAmpliado, margemEsquerda } from './cartaoAmpliado'

const SEM_VISTA = null

export function useEstiloAmpliado(ampliado: boolean, posicao: { x: number; y: number }): CSSProperties | undefined {
  const transform = useStore((s) => (ampliado ? s.transform : SEM_VISTA))
  const largura = useStore((s) => (ampliado ? s.width : 0))
  const altura = useStore((s) => (ampliado ? s.height : 0))
  const gaveta = useGaveta()
  const fixa = useGavetaFixa()
  if (!ampliado || !transform) return undefined
  const area = areaDoAmpliado({ largura, altura }, margemEsquerda(gaveta !== null, fixa))
  const e = estiloDoAmpliado(area, { x: transform[0], y: transform[1], zoom: transform[2] }, posicao)
  return { ...e, position: 'absolute', transformOrigin: '0 0' }
}
