// Avisos "criou N blocos · Desfazer" (F6, T42.5): o estado dos lotes que os agentes desenharam. O `receber` vai
// para o useDocumento (que ve o `blocos:mudou`); o `desfazer` tira os blocos que ainda estao na lousa.
import { useCallback, useState, type RefObject } from 'react'
import type { DocumentoBlocos } from '../../../../shared/blocos'
import { somarLotes, type AvisoDeLote, type LoteAgente } from './lotes'
import type { Enviar } from './useDesfazer'

export interface LotesDoAgente {
  avisos: AvisoDeLote[]
  desfazer(quadroId: string): void
  fechar(quadroId: string): void
}

interface Estado {
  avisos: AvisoDeLote[]
  vistos: ReadonlySet<string>
}

const INICIAL: Estado = { avisos: [], vistos: new Set() }

/** O estado e o `receber`; avisos e vistos andam juntos num estado so (o atualizador fica puro no StrictMode). */
export function useReceberLotes(): { estado: Estado; receber(l: LoteAgente[]): void; fechar(quadroId: string): void } {
  const [estado, setEstado] = useState<Estado>(INICIAL)
  const receber = useCallback((novos: LoteAgente[]) => setEstado((s) => somarLotes(s.avisos, novos, s.vistos)), [])
  const fechar = useCallback(
    (quadroId: string) => setEstado((s) => ({ ...s, avisos: s.avisos.filter((a) => a.quadroId !== quadroId) })),
    [],
  )
  return { estado, receber, fechar }
}

/** "Desfazer": um `remover` que entra na pilha, entao o Ctrl+Z traz o lote de volta. */
export function useLotesDoAgente(
  recebidos: ReturnType<typeof useReceberLotes>,
  docRef: RefObject<DocumentoBlocos>,
  enviar: Enviar,
): LotesDoAgente {
  const { estado, fechar } = recebidos
  const desfazer = useCallback(
    (quadroId: string) => {
      const aviso = estado.avisos.find((a) => a.quadroId === quadroId)
      fechar(quadroId)
      if (!aviso) return
      // o que o usuario ja apagou fica de fora
      const existem = new Set(docRef.current.blocos.map((b) => b.id))
      const ids = aviso.ids.filter((id) => existem.has(id))
      if (ids.length > 0) void enviar([{ op: 'remover', ids }])
    },
    [estado.avisos, fechar, docRef, enviar],
  )
  return { avisos: estado.avisos, desfazer, fechar }
}
