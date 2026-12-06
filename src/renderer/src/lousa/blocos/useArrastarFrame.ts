import type { NodeChange } from '@xyflow/react'
import { useCallback, useRef, type RefObject } from 'react'
import type { DocumentoBlocos } from '../../../../shared/blocos'
import type { NoLousa } from '../nos'
import { comFilhosDoFrame, dentroDoFrame } from './frames'

/**
 * Arrastar um frame leva os blocos que estao inteiros dentro dele (T39.6). No primeiro movimento do arraste
 * guarda quem esta dentro (pela caixa do documento, que ainda e a de antes de mexer); o fim limpa.
 * Movimento sem arraste (setas do teclado) chega ja com `dragging: false`: calcula na hora.
 */
export function useArrastarFrame(docRef: RefObject<DocumentoBlocos>, nosRef: RefObject<NoLousa[]>): (m: NodeChange<NoLousa>[]) => NodeChange<NoLousa>[] {
  const filhos = useRef(new Map<string, string[]>())
  return useCallback(
    (mudancas) => {
      const blocos = docRef.current.blocos
      for (const m of mudancas) {
        if (m.type !== 'position' || !m.position) continue
        const frame = blocos.find((b) => b.id === m.id && b.tipo === 'frame')
        if (frame && !filhos.current.has(m.id)) filhos.current.set(m.id, dentroDoFrame(frame, blocos))
      }
      if (filhos.current.size === 0) return mudancas
      const resultado = comFilhosDoFrame(mudancas, nosRef.current, filhos.current)
      for (const m of mudancas) if (m.type === 'position' && m.dragging !== true) filhos.current.delete(m.id)
      return resultado
    },
    [docRef, nosRef],
  )
}
