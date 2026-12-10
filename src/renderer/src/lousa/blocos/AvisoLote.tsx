// O aviso "Revisor criou 5 blocos · Desfazer" (F6, T42.5). Some sozinho em 20 s; com o mouse em cima, espera.
import { useEffect, useState } from 'react'
import { fraseDoLote, type AvisoDeLote } from './lotes'

export const SOME_EM_MS = 20_000

interface Props {
  avisos: AvisoDeLote[]
  nome(quadroId: string): string
  aoDesfazer(quadroId: string): void
  aoFechar(quadroId: string): void
}

function Um({ aviso, nome, aoDesfazer, aoFechar }: Omit<Props, 'avisos'> & { aviso: AvisoDeLote }): React.JSX.Element {
  const [parado, setParado] = useState(false)
  const { quadroId, ids } = aviso
  // cada lote novo do mesmo agente recomeca a contagem
  useEffect(() => {
    if (parado) return
    const t = window.setTimeout(() => aoFechar(quadroId), SOME_EM_MS)
    return () => window.clearTimeout(t)
  }, [parado, quadroId, ids.length, aoFechar])
  return (
    <div className="lote-aviso" role="status" onMouseEnter={() => setParado(true)} onMouseLeave={() => setParado(false)}>
      <span>{fraseDoLote(nome(quadroId), ids.length)}</span>
      <button type="button" className="lote-desfazer" onClick={() => aoDesfazer(quadroId)}>
        Desfazer
      </button>
      <button type="button" className="lote-fechar" aria-label="Fechar aviso" onClick={() => aoFechar(quadroId)}>
        ✕
      </button>
    </div>
  )
}

export function AvisoLote({ avisos, ...resto }: Props): React.JSX.Element | null {
  if (avisos.length === 0) return null
  return (
    <div className="lotes-avisos" data-sobre-lousa>
      {avisos.map((a) => (
        <Um key={a.quadroId} aviso={a} {...resto} />
      ))}
    </div>
  )
}
