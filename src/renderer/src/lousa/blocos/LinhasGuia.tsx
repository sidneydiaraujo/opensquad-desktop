import { useStore, ViewportPortal } from '@xyflow/react'
import { useSyncExternalStore, type JSX } from 'react'
import { assinarGuias, guiasAtuais } from './guias'

/** As linhas de alinhamento durante o arraste: 1,5 px na tela em qualquer zoom. */
export function LinhasGuia(): JSX.Element | null {
  const guias = useSyncExternalStore(assinarGuias, guiasAtuais)
  const zoom = useStore((s) => (guias.length > 0 ? s.transform[2] : 1))
  if (guias.length === 0) return null
  const fio = 1.5 / zoom
  return (
    <ViewportPortal>
      {guias.map((g) => (
        <div
          key={`${g.eixo}${g.em}`}
          className="guia-alinhar"
          style={
            g.eixo === 'v'
              ? { left: g.em - fio / 2, top: g.de, width: fio, height: g.ate - g.de }
              : { left: g.de, top: g.em - fio / 2, width: g.ate - g.de, height: fio }
          }
        />
      ))}
    </ViewportPortal>
  )
}
