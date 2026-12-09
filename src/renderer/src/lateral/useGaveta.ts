// A gaveta aberta agora (ou null), para qualquer componente acompanhar sem receber prop: a barra mora dentro
// da lousa e a Lateral fora dela.
import { useSyncExternalStore } from 'react'
import { aoMudarGaveta, gavetaAtual, type Gaveta } from './gaveta'

export function useGaveta(): Gaveta | null {
  return useSyncExternalStore((avisar) => aoMudarGaveta(() => avisar()), gavetaAtual)
}
