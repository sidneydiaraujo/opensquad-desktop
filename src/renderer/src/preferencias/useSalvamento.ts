import { useSyncExternalStore } from 'react'
import { aoMudarSalvamento, estadoDoSalvamento } from './loja'
import type { EstadoDoSalvamento } from './salvamento'

/** O estado do salvamento das escolhas da tela, para o rodape dos Ajustes (T46.3). */
export function useSalvamento(): EstadoDoSalvamento {
  return useSyncExternalStore(aoMudarSalvamento, estadoDoSalvamento)
}
