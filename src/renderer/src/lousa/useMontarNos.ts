// Quadros e sites viram os nos do React Flow sempre que o estado muda; o que nao mudou fica (R4.23). Saiu do
// Lousa.tsx (CG-D2b) para dar lugar ao quadro de site, que entra junto e nunca some neste efeito.
import type { Dispatch, SetStateAction } from 'react'
import { useEffect } from 'react'
import type { EstadoTela } from '../../../shared/model'
import { juntarComAtuais } from './juntarNos'
import { montarNos, type AcoesLousa, type NoLousa } from './nos'
import { nosDeSites, type AcoesSite } from './sites/nosDeSites'

export function useMontarNos(
  estado: EstadoTela | null,
  quadros: AcoesLousa,
  sites: AcoesSite,
  setNos: Dispatch<SetStateAction<NoLousa[]>>,
): void {
  useEffect(() => {
    if (!estado) return
    // os blocos tem o proprio efeito (useBlocos): aqui eles passam sem mudar
    setNos((atuais) => [
      ...juntarComAtuais<NoLousa>([...montarNos(estado, quadros), ...nosDeSites(estado.sites, sites)], atuais),
      ...atuais.filter((n) => n.type === 'bloco'),
    ])
  }, [estado, quadros, sites, setNos])
}
