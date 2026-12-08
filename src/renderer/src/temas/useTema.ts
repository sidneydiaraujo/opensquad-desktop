// O tema da tela como estado do React (F1b): quem desenha por JS e nao por CSS (React Flow) re-renderiza
// quando o tema troca. As cores em CSS nao precisam disto: os tokens em <html> ja mudam sozinhos.
import { useSyncExternalStore } from 'react'
import { aoMudarTema, temaAtual } from './aplicar'
import type { NomeTema } from './contrato'

export function useTema(): NomeTema {
  return useSyncExternalStore(aoMudarTema, temaAtual)
}

/** Nome que o React Flow usa para o modo de cor (`colorMode`). */
export const modoDeCorDoFluxo = (tema: NomeTema): 'light' | 'dark' => (tema === 'claro' ? 'light' : 'dark')
