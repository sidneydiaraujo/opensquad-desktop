import type { NodeChange } from '@xyflow/react'
import { useCallback, useEffect, useRef, type RefObject } from 'react'
import type { Caixa, DocumentoBlocos } from '../../../../shared/blocos'
import type { NoLousa } from '../nos'
import { dentroDoFrame } from './frames'
import { alinharComOutros, caixaDeTodas, mostrarGuias, PERTO } from './guias'

/**
 * Gruda o arraste no alinhamento dos outros blocos (Fatia 52). So blocos: um terminal no meio da selecao desliga. Alt
 * apertado solta. O React Flow recalcula cada passo do ponto onde o mouse esta, entao mexer na posicao nao acumula.
 */
export function useGuias(docRef: RefObject<DocumentoBlocos>, zoom: () => number): (m: NodeChange<NoLousa>[]) => NodeChange<NoLousa>[] {
  // quem pode servir de referencia, escolhido no comeco do arraste; null = nao esta arrastando
  const outras = useRef<Caixa[] | null>(null)
  const alt = useRef(false)
  useEffect(() => {
    const ver = (e: PointerEvent): void => void (alt.current = e.altKey)
    window.addEventListener('pointermove', ver, { capture: true, passive: true })
    return () => window.removeEventListener('pointermove', ver, true)
  }, [])
  return useCallback(
    (mudancas) => {
      const movidas = mudancas.flatMap((m) => (m.type === 'position' && m.position ? [{ ...m, position: m.position }] : []))
      if (movidas.length === 0) return mudancas
      const arrastando = movidas.some((m) => m.dragging === true)
      const blocos = docRef.current.blocos
      const porId = new Map(blocos.map((b) => [b.id, b]))
      if (arrastando && outras.current === null) {
        const ids = new Set(movidas.map((m) => m.id))
        for (const id of [...ids]) {
          const b = porId.get(id)
          if (b?.tipo === 'frame') dentroDoFrame(b, blocos).forEach((f) => ids.add(f))
        }
        outras.current = blocos.filter((b) => !ids.has(b.id)).map((b) => b.caixa)
      }
      const referencia = outras.current
      if (!arrastando) {
        outras.current = null
        mostrarGuias([])
      }
      // tecla de seta (sem arraste antes) anda exato
      if (!referencia || alt.current || movidas.some((m) => !porId.has(m.id))) {
        mostrarGuias([])
        return mudancas
      }
      const minha = caixaDeTodas(movidas.map((m) => ({ ...porId.get(m.id)!.caixa, ...m.position })))
      const { dx, dy, guias } = alinharComOutros(minha, referencia, PERTO / zoom())
      if (arrastando) mostrarGuias(guias)
      if (dx === 0 && dy === 0) return mudancas
      return mudancas.map((m) => (m.type === 'position' && m.position ? { ...m, position: { x: m.position.x + dx, y: m.position.y + dy } } : m))
    },
    [docRef, zoom],
  )
}
