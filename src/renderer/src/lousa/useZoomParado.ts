import { useStoreApi } from '@xyflow/react'
import { useEffect, useState } from 'react'

/** Quanto a lousa fica parada para o zoom novo valer (ms). */
export const ZOOM_PARADO_MS = 150

/**
 * O zoom da lousa, so depois que ele para (Fatia 50). Seguir o zoom passo a passo refazia todos os quadros, com os
 * terminais, a cada passo da roda; o terminal so redesenha a letra com o zoom parado mesmo (A1).
 */
export function useZoomParado(): number {
  const loja = useStoreApi()
  const [zoom, setZoom] = useState(() => loja.getState().transform[2])
  useEffect(() => {
    let relogio: number | undefined
    let ultimo = loja.getState().transform[2]
    setZoom(ultimo)
    const parar = loja.subscribe((s) => {
      if (s.transform[2] === ultimo) return
      ultimo = s.transform[2]
      window.clearTimeout(relogio)
      relogio = window.setTimeout(() => setZoom(ultimo), ZOOM_PARADO_MS)
    })
    return () => {
      window.clearTimeout(relogio)
      parar()
    }
  }, [loja])
  return zoom
}
