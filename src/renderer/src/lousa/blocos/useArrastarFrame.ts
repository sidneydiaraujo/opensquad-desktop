import type { NodeChange } from '@xyflow/react'
import { useCallback, useRef, type RefObject } from 'react'
import type { DocumentoBlocos } from '../../../../shared/blocos'
import type { NoLousa } from '../nos'
import { grupoAberto } from '../esquema/janelas'
import { vaoJunto } from '../esquema/juntos'
import { comFilhosDoFrame } from './frames'

/**
 * Arrastar um frame leva os blocos que estao inteiros dentro dele (T39.6); um bloco agrupado leva o grupo e um
 * recolhido, o ramo que ele guarda (Fatia 53). Puxar o tamanho pela borda muda so o proprio. No primeiro movimento do arraste
 * guarda quem esta dentro (pela caixa do documento, que ainda e a de antes de mexer); o fim limpa.
 * Movimento sem arraste (setas do teclado) chega ja com `dragging: false`: calcula na hora.
 */
export function useArrastarFrame(docRef: RefObject<DocumentoBlocos>, nosRef: RefObject<NoLousa[]>): (m: NodeChange<NoLousa>[]) => NodeChange<NoLousa>[] {
  const filhos = useRef(new Map<string, string[]>())
  return useCallback(
    (mudancas) => {
      const puxados = new Set(mudancas.flatMap((m) => (m.type === 'dimensions' ? [m.id] : [])))
      for (const m of mudancas) {
        if (m.type !== 'position' || !m.position || puxados.has(m.id) || filhos.current.has(m.id)) continue
        const junto = vaoJunto(docRef.current, m.id, grupoAberto.ler())
        if (junto.length > 0) filhos.current.set(m.id, junto)
      }
      if (filhos.current.size === 0) return mudancas
      const resultado = comFilhosDoFrame(mudancas, nosRef.current, filhos.current)
      for (const m of mudancas) if (m.type === 'position' && m.dragging !== true) filhos.current.delete(m.id)
      return resultado
    },
    [docRef, nosRef],
  )
}
