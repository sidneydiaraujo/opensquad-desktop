// A lateral esta fixa (alfinete)? Para a casca das gavetas (o botao) e a lousa (a margem do ampliado) acompanharem.
import { useSyncExternalStore } from 'react'
import { aoMudarGavetaFixa, gavetaFixa } from './gaveta'

export function useGavetaFixa(): boolean {
  return useSyncExternalStore((avisar) => aoMudarGavetaFixa(() => avisar()), gavetaFixa)
}
